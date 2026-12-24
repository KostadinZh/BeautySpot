import { describe, expect, it } from "vitest";
import { createRateLimiter } from "../server/rate-limit.mjs";

describe("static server rate limits", () => {
  it("limits pages separately from assets and resets after a minute", () => {
    let time = 0;
    const limiter = createRateLimiter({ now: () => time });
    const req = { headers: {}, socket: { remoteAddress: "127.0.0.1" } };
    for (let i = 0; i < 120; i++) expect(limiter(req, false)).toBe(true);
    expect(limiter(req, false)).toBe(false);
    expect(limiter(req, true)).toBe(true);
    time = 60000;
    expect(limiter(req, false)).toBe(true);
  });
  it("ignores untrusted forwarded addresses", () => {
    const limiter = createRateLimiter();
    const req = {
      headers: { "x-forwarded-for": "1.1.1.1" },
      socket: { remoteAddress: "127.0.0.1" },
    };
    for (let i = 0; i < 120; i++) limiter(req, false);
    req.headers["x-forwarded-for"] = "2.2.2.2";
    expect(limiter(req, false)).toBe(false);
    expect(limiter(req, false, true)).toBe(true);
  });
});
