import { describe, expect, it } from "vitest";
import {
  isAgeEligible,
  isPublicSupabaseConfig,
  validPassword,
} from "../src/security";
import { securityHeaders } from "../server/security.mjs";

describe("security guards", () => {
  it("uses a conservative month-only age check", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    expect(isAgeEligible("2012-11", now)).toBe(true);
    expect(isAgeEligible("2012-12", now)).toBe(false);
    expect(isAgeEligible("2013-01", now)).toBe(false);
    expect(isAgeEligible("invalid", now)).toBe(false);
  });
  it("only accepts public keys with secure URLs", () => {
    const jwt = (role: string) => "x." + btoa(JSON.stringify({ role })) + ".x";
    expect(
      isPublicSupabaseConfig(
        "https://example.supabase.co",
        "sb_publishable_test",
      ),
    ).toBe(true);
    expect(
      isPublicSupabaseConfig("https://example.supabase.co", jwt("anon")),
    ).toBe(true);
    expect(
      isPublicSupabaseConfig(
        "https://example.supabase.co",
        jwt("service_role"),
      ),
    ).toBe(false);
    expect(
      isPublicSupabaseConfig("https://example.supabase.co", "sb_secret_test"),
    ).toBe(false);
    expect(
      isPublicSupabaseConfig("http://example.com", "sb_publishable_test"),
    ).toBe(false);
    expect(
      isPublicSupabaseConfig("http://127.0.0.1:54321", "sb_publishable_test"),
    ).toBe(true);
  });
  it("rejects blank and oversized passwords", () => {
    expect(validPassword("        ")).toBe(false);
    expect(validPassword("short")).toBe(false);
    expect(validPassword("a".repeat(129))).toBe(false);
    expect(validPassword("a".repeat(8))).toBe(true);
  });
  it("restricts scripts and frames in production", () => {
    const headers = securityHeaders();
    expect(headers["Content-Security-Policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["Content-Security-Policy"]).not.toContain(
      "'unsafe-inline' https",
    );
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
  });
});
