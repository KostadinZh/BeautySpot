// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";

const mocks = vi.hoisted(() => {
  const values = new Map<string, unknown>();
  const read = vi.fn();
  const write = vi.fn();
  const query = {
    select: () => query,
    eq: () => query,
    abortSignal: () => query,
    maybeSingle: read,
    upsert: write,
  };
  return { values, read, write, client: { from: () => query, rpc: write } };
});

vi.mock("../src/data", () => ({
  supabase: mocks.client,
  storage: {
    get: (key: string, fallback: unknown) => mocks.values.get(key) ?? fallback,
    set: (key: string, value: unknown) => mocks.values.set(key, value),
  },
}));

import { useCustomerData } from "../src/useCustomerData";

const user = { id: "account-a" } as User;
beforeEach(() => {
  mocks.values.clear();
  mocks.read.mockReset();
  mocks.write.mockReset();
  mocks.write.mockResolvedValue({ data: 1, error: null });
});

describe("customer data", () => {
  it("keeps guest and account favorites separate across sign-in and sign-out", async () => {
    mocks.values.set("favorites_v2", ["guest-salon"]);
    mocks.read.mockResolvedValue({
      data: { bookings: [], favorites: ["account-salon"], version: 0 },
      error: null,
    });
    const { result, rerender } = renderHook(
      ({ current }: { current: User | null }) => useCustomerData(current),
      {
        initialProps: { current: null as User | null },
      },
    );
    expect(result.current.favorites).toEqual(["guest-salon"]);
    rerender({ current: user });
    await waitFor(() => expect(result.current.syncStatus).toBe("ready"));
    expect(result.current.favorites).toEqual(["account-salon"]);
    act(() => result.current.setFavorites(["updated"]));
    await waitFor(() =>
      expect(mocks.write).toHaveBeenCalledWith(
        "save_customer_data",
        expect.objectContaining({ p_expected_version: 0 }),
      ),
    );
    rerender({ current: null });
    await waitFor(() =>
      expect(result.current.favorites).toEqual(["guest-salon"]),
    );
  });

  it("retains local edits and retries after a failed connection", async () => {
    mocks.read
      .mockResolvedValueOnce({ data: null, error: new Error("offline") })
      .mockResolvedValueOnce({
        data: { bookings: [], favorites: ["old"], version: 0 },
        error: null,
      });
    const { result } = renderHook(() => useCustomerData(user));
    await waitFor(() => expect(result.current.syncStatus).toBe("unavailable"));
    act(() => result.current.setFavorites(["new"]));
    act(() => result.current.retrySync());
    await waitFor(() => expect(result.current.syncStatus).toBe("conflict"));
    expect(result.current.conflictData).toEqual({
      local: { bookings: [], favorites: ["new"] },
      remote: { bookings: [], favorites: ["old"], version: 0 },
    });
    expect(mocks.write).not.toHaveBeenCalled();
    act(() => result.current.resolveConflict("local"));
    await waitFor(() => expect(result.current.syncStatus).toBe("ready"));
    await waitFor(() => expect(mocks.write).toHaveBeenCalled());
    expect(result.current.favorites).toEqual(["new"]);
  });
});
