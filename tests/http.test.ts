import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAppServer } from "../server/start.mjs";
import { pageInfo, publicPages, siteOrigin } from "../src/seo";

let root: string;
let server: ReturnType<typeof createAppServer>;
let base: string;
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "beautyspot-http-"));
  await writeFile(join(root, "index.html"), "<h1>Home</h1>");
  await mkdir(join(root, "salon", "atelier-no8"), { recursive: true });
  await writeFile(
    join(root, "salon", "atelier-no8", "index.html"),
    "<h1>Salon</h1>",
  );
  server = createAppServer({
    root,
    config: { origin: "", publicPaths: ["/", "/salon/atelier-no8"] },
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
});
afterAll(async () => {
  await new Promise<void>((done) => server.close(() => done()));
  await rm(root, { recursive: true, force: true });
});
describe("public SEO and HTTP", () => {
  it("only accepts HTTPS origins and indexes known public pages", () => {
    expect(siteOrigin("https://example.com/")).toBe("https://example.com");
    expect(() => siteOrigin("http://example.com")).toThrow();
    expect(pageInfo("/profile").public).toBe(false);
    expect(publicPages.every((p) => p.public)).toBe(true);
  });
  it("serves public pages and security headers", async () => {
    const response = await fetch(base + "/salon/atelier-no8");
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Salon");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
  it("returns real 404s and protects private routes from indexing", async () => {
    expect((await fetch(base + "/missing")).status).toBe(404);
    expect((await fetch(base + "/.build-config.json")).status).toBe(404);
    const privatePage = await fetch(base + "/profile");
    expect(privatePage.headers.get("x-robots-tag")).toContain("noindex");
    expect((await fetch(base + "/book/not-real")).status).toBe(404);
    expect((await fetch(base + "/", { method: "POST" })).status).toBe(405);
  });
});
