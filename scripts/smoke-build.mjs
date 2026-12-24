import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createAppServer } from "../server/start.mjs";

const config = JSON.parse(await readFile("dist/.build-config.json", "utf8"));
const server = createAppServer({ config: { ...config, origin: "" } });
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
try {
  for (const path of config.publicPaths) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, /<h1[ >]/, path);
    assert.match(html, /<title>[^<]+<\/title>/, path);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  }
  assert.equal((await fetch(base + "/missing-page")).status, 404);
  const salon = config.publicPaths.find((path) => path.startsWith("/salon/"));
  assert.ok(salon);
  assert.equal((await fetch(base + "/book/" + salon.slice(7))).status, 200);
  assert.equal((await fetch(base + "/book/not-a-salon")).status, 404);
  for (const path of ["/salon/demo-1790000000000", "/book/demo-1790000000000"]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("x-robots-tag"), /noindex/);
  }
  const profile = await fetch(base + "/profile");
  assert.equal(profile.status, 200);
  assert.match(profile.headers.get("x-robots-tag"), /noindex/);
  const robots = await (await fetch(base + "/robots.txt")).text();
  if (config.origin) {
    assert.match(robots, /Sitemap:/);
    assert.equal((await fetch(base + "/sitemap.xml")).status, 200);
  } else assert.match(robots, /Disallow: \/\s*$/);
  console.log(
    "Build smoke passed for " +
      config.publicPaths.length +
      " public pages, private routes and 404.",
  );
} finally {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
}
