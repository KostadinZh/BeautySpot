// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { storage } from "../src/data";

beforeEach(() => localStorage.clear());
describe("account storage cleanup", () => {
  it("removes only the deleted account's local data", () => {
    storage.set("account_v2:a", { bookings: [] });
    storage.set("account_v2:b", { bookings: ["keep"] });
    storage.set("booking_draft_v1:a:salon", { date: "2026-12-25" });
    storage.set("reviews_v2:a", { one: 5 });
    storage.set("analytics_pending_v1", "a");
    storage.set("bookings_v2", ["guest"]);
    storage.removeAccount("a");
    expect(storage.get("account_v2:a", null)).toBeNull();
    expect(storage.get("booking_draft_v1:a:salon", null)).toBeNull();
    expect(storage.get("reviews_v2:a", null)).toBeNull();
    expect(storage.get("analytics_pending_v1", null)).toBeNull();
    expect(storage.get("account_v2:b", null)).toEqual({ bookings: ["keep"] });
    expect(storage.get("bookings_v2", null)).toEqual(["guest"]);
  });
});
