import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const values = new Map<string, unknown>();
  const rpc = vi.fn();
  return { values, rpc };
});
vi.mock("../src/data", () => ({
  supabase: { rpc: mocks.rpc },
  storage: {
    get: (k: string, fallback: unknown) => mocks.values.get(k) ?? fallback,
    set: (k: string, value: unknown) => mocks.values.set(k, value),
    remove: (k: string) => mocks.values.delete(k),
  },
}));
import { recordEvent, setAnalyticsConsent, finishPendingSignup } from "../src/analytics";

beforeEach(() => {
  mocks.values.clear();
  mocks.rpc.mockReset().mockResolvedValue({ error: null });
});
describe("optional analytics", () => {
  it("only sends for the consenting account and stops after withdrawal", async () => {
    expect(await recordEvent("a", "demo_booking")).toBe(false);
    setAnalyticsConsent("a", true);
    expect(await recordEvent("b", "demo_booking")).toBe(false);
    expect(await recordEvent("a", "demo_booking")).toBe(true);
    setAnalyticsConsent("a", false);
    expect(await recordEvent("a", "demo_booking")).toBe(false);
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  });
  it("counts a pending signup only once for the matching account", () => {
    setAnalyticsConsent("a", true);
    mocks.values.set("analytics_pending_v1", "a");
    finishPendingSignup("b");
    finishPendingSignup("a");
    finishPendingSignup("a");
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  });
});
