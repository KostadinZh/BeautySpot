import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
async function file(name: string) {
  return readFile(new URL("../supabase/" + name, import.meta.url), "utf8");
}
async function asUser(id: string) {
  await db.exec(
    "reset role; set role authenticated; select set_config('request.jwt.claim.sub', '" +
      id +
      "', false)",
  );
}
beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role supabase_auth_admin;
    create schema auth; create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
    $$;
    grant usage on schema auth, public to anon, authenticated, supabase_auth_admin;
  `);
  // PGlite provides gen_random_uuid in core; hosted Supabase provides pgcrypto.
  await db.exec(
    (await file("schema.sql")).replace(
      "create extension if not exists pgcrypto;",
      "",
    ),
  );
  await db.exec(
    "grant all on all tables in schema public to anon, authenticated",
  );
  await db.exec(await file("upgrade.sql"));
  await db.exec(
    "grant all on all tables in schema public to anon, authenticated",
  );
  await db.exec(await file("hardening.sql"));
  await db.exec(await file("auth-protection.sql"));
  await db.exec(`insert into auth.users values ('${a}', '{"full_name":"A"}'), ('${b}', '{"full_name":"B"}');
    insert into public.customer_data(user_id, favorites) values ('${a}', array['private-a']), ('${b}', array['private-b']);`);
  await db.exec(await file("sync.sql"));
  await db.exec(await file("analytics.sql"));
}, 60000);
afterAll(async () => {
  await db.close();
});

describe("PostgreSQL RLS and limits", () => {
  it("denies anonymous access to private tables and privileged functions", async () => {
    await db.exec(
      "reset role; set role anon; select set_config('request.jwt.claim.sub', '', false)",
    );
    await expect(db.exec("select * from public.profiles")).rejects.toThrow();
    await expect(
      db.exec("select * from public.customer_data"),
    ).rejects.toThrow();
    await expect(
      db.query(
        "select public.save_customer_data($1, 0, '[]', array[]::text[])",
        [a],
      ),
    ).rejects.toThrow();
    await expect(
      db.exec("select public.delete_own_account()"),
    ).rejects.toThrow();
    await expect(
      db.query("select public.record_beautyspot_event($1, 'sign_up')", [a]),
    ).rejects.toThrow();
    await expect(
      db.exec("select public.beautyspot_password_check('{}')"),
    ).rejects.toThrow();
    await db.exec("reset role");
  });
  it("keeps trigger and private schema functions unavailable to clients", async () => {
    await asUser(a);
    await expect(
      db.exec("select * from beautyspot_private.password_attempts"),
    ).rejects.toThrow();
    await expect(
      db.exec("select public.beautyspot_password_check('{}')"),
    ).rejects.toThrow();
    await expect(
      db.query(
        "select public.save_customer_data(null, 0, '[]', array[]::text[])",
      ),
    ).rejects.toThrow();
    await expect(
      db.query(
        "select public.save_customer_data($1, null, '[]', array[]::text[])",
        [a],
      ),
    ).rejects.toThrow();
    expect(
      (
        await db.query(
          "select has_function_privilege('authenticated', 'public.handle_new_beautyspot_user()', 'EXECUTE') as allowed",
        )
      ).rows,
    ).toEqual([{ allowed: false }]);
  });
  it("runs the read-only migration preflight", async () => {
    await db.exec("reset role");
    const result = await db.query<{
      beautyspot_preflight: {
        tables: {
          name: string;
          exists_in_public: boolean;
          rls_enabled: boolean;
        }[];
      };
    }>(await file("preflight.sql"));
    expect(result.rows[0].beautyspot_preflight.tables).toHaveLength(8);
    expect(
      result.rows[0].beautyspot_preflight.tables
        .filter((t) => t.exists_in_public)
        .every((t) => t.rls_enabled),
    ).toBe(true);
  });
  it("records versioned acceptance for new users after legal migration", async () => {
    await db.exec("reset role");
    await db.exec(await file("legal.sql"));
    const c = "00000000-0000-4000-8000-000000000003";
    await expect(
      db.exec("insert into auth.users values ('" + c + "', '{}')"),
    ).rejects.toThrow();
    await db.query("insert into auth.users values ($1, $2::jsonb)", [
      c,
      JSON.stringify({
        terms_version: "2026-12-24-v2",
        privacy_version: "2026-12-24-v2",
        terms_accepted: true,
        age_eligible: true,
      }),
    ]);
    expect(
      (
        await db.query(
          "select terms_version from public.terms_acceptances where user_id=$1",
          [c],
        )
      ).rows,
    ).toEqual([{ terms_version: "2026-12-24-v2" }]);
  });
  it("isolates two accounts even when an ID is changed", async () => {
    await asUser(a);
    expect(
      (await db.query("select user_id from public.customer_data")).rows,
    ).toEqual([{ user_id: a }]);
    await asUser(b);
    expect(
      (
        await db.query(
          "select user_id from public.customer_data where user_id = $1",
          [a],
        )
      ).rows,
    ).toEqual([]);
    await expect(
      db.query(
        "select public.save_customer_data($1, 0, '[]'::jsonb, array['stolen'])",
        [a],
      ),
    ).rejects.toThrow();
    expect((await db.query("select id from public.profiles")).rows).toEqual([
      { id: b },
    ]);
  });
  it("blocks role escalation and oversized customer data", async () => {
    await asUser(b);
    await expect(
      db.exec("update public.profiles set role = 'admin'"),
    ).rejects.toThrow();
    await expect(
      db.exec(
        "insert into public.profiles(id, role) values ('" + b + "', 'admin')",
      ),
    ).rejects.toThrow();
    await expect(
      db.query(
        "select public.save_customer_data($1, 0, jsonb_build_array(repeat('x', 70000)), array[]::text[])",
        [b],
      ),
    ).rejects.toThrow();
    await expect(
      db.exec(
        "insert into public.bookings(customer_id, service_id, starts_at) values ('" +
          b +
          "', '" +
          a +
          "', now())",
      ),
    ).rejects.toThrow();
  });
  it("rejects stale concurrent writes and direct table writes", async () => {
    await asUser(a);
    const save = (version: number, favorite: string) =>
      db.query(
        "select public.save_customer_data($1, $2, '[]'::jsonb, array[$3]::text[]) as version",
        [a, version, favorite],
      );
    expect((await save(0, "first")).rows).toEqual([{ version: 1 }]);
    await expect(save(0, "second")).rejects.toThrow();
    expect(
      (
        await db.query(
          "select favorites from public.customer_data where user_id=$1",
          [a],
        )
      ).rows,
    ).toEqual([{ favorites: ["first"] }]);
    await expect(
      db.exec("update public.customer_data set favorites=array['bypass']"),
    ).rejects.toThrow();
  });
  it("validates booking fields in the database", async () => {
    await asUser(b);
    const valid = {
      id: "demo-id",
      salonId: "atelier-no8",
      salon: "Atelier No. 8",
      service: "Услуга",
      date: "2026-12-25",
      time: "10:00",
      price: 25,
      duration: 45,
      createdAt: "2026-12-24T12:00:00Z",
    };
    const save = (booking: unknown) =>
      db.query(
        "select public.save_customer_data($1, 0, $2::jsonb, array[]::text[])",
        [b, JSON.stringify([booking])],
      );
    await expect(save({ ...valid, time: "25:00" })).rejects.toThrow();
    await expect(save({ ...valid, date: "2026-02-31" })).rejects.toThrow();
    await expect(save({ ...valid, admin: true })).rejects.toThrow();
    await expect(save(valid)).resolves.toBeTruthy();
  });
  it("limits repeated invalid password hook events without blocking a valid password", async () => {
    await db.exec("reset role");
    const call = async (valid: boolean) =>
      (
        await db.query<{ result: { decision: string } }>(
          "select public.beautyspot_password_check($1::jsonb) as result",
          [JSON.stringify({ user_id: a, valid })],
        )
      ).rows[0].result.decision;
    for (let i = 0; i < 4; i++) expect(await call(false)).toBe("continue");
    expect(await call(false)).toBe("reject");
    expect(await call(false)).toBe("reject");
    expect(await call(true)).toBe("continue");
  });
  it("requires recent authentication for account deletion", async () => {
    await db.exec("reset role");
    await db.exec(await file("account-lifecycle.sql"));
    const c = "00000000-0000-4000-8000-000000000003";
    await asUser(c);
    await db.exec("select set_config('request.jwt.claims', '{}', false)");
    await expect(
      db.exec("select public.delete_own_account()"),
    ).rejects.toThrow();
    await db.query("select set_config('request.jwt.claims', $1, false)", [
      JSON.stringify({ iat: Math.floor(Date.now() / 1000) }),
    ]);
    await expect(
      db.exec("select public.delete_own_account()"),
    ).rejects.toThrow();
    await db.query("select set_config('request.jwt.claims', $1, false)", [
      JSON.stringify({
        amr: [
          {
            method: "password",
            timestamp: Math.floor(Date.now() / 1000) - 600,
          },
        ],
      }),
    ]);
    await expect(
      db.exec("select public.delete_own_account()"),
    ).rejects.toThrow();
    await db.query("select set_config('request.jwt.claims', $1, false)", [
      JSON.stringify({
        amr: [{ method: "password", timestamp: Math.floor(Date.now() / 1000) }],
      }),
    ]);
    await db.exec("select public.delete_own_account()");
    await db.exec("reset role");
    expect(
      (await db.query("select id from auth.users where id=$1", [c])).rows,
    ).toEqual([]);
  });
  it("counts only allowed analytics events for the current account and caps abuse", async () => {
    await asUser(b);
    await expect(
      db.query("select public.record_beautyspot_event($1, 'sign_up')", [a]),
    ).rejects.toThrow();
    await expect(
      db.query("select public.record_beautyspot_event($1, 'purchase')", [b]),
    ).rejects.toThrow();
    await db.query(
      "select public.record_beautyspot_event($1, 'demo_booking') from generate_series(1,60)",
      [b],
    );
    await expect(
      db.query("select public.record_beautyspot_event($1, 'demo_booking')", [
        b,
      ]),
    ).rejects.toThrow();
    await db.exec("reset role");
    expect(
      (
        await db.query(
          "select count from beautyspot_private.analytics_daily where event='demo_booking'",
        )
      ).rows,
    ).toEqual([{ count: 60 }]);
  });
});
