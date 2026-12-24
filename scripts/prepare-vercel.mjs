import assert from "node:assert/strict";
import { access, readFile, rm } from "node:fs/promises";

const config = JSON.parse(await readFile("dist/.build-config.json", "utf8"));
const routing = JSON.parse(await readFile("vercel.json", "utf8"));
const bookingRule = routing.rewrites.find((rule) => rule.source.startsWith("/book/"));
assert.ok(bookingRule, "Missing booking rewrite");
const match = /^\/book\/:id\(([^)]+)\)$/.exec(bookingRule.source);
assert.ok(match, "Booking rewrite must list the supported salon IDs");
const actual = match[1].split("|").sort();
const expected = config.publicPaths
  .filter((path) => path.startsWith("/salon/"))
  .map((path) => path.slice("/salon/".length))
  .sort();
assert.deepEqual(actual, expected, "Update Vercel booking rewrites when the catalog changes");
for (const path of config.publicPaths) {
  await access(path === "/" ? "dist/index.html" : `dist${path}/index.html`);
}
await access("dist/__app.html");
await access("dist/404.html");
// The Node server uses this file locally. Static hosting does not need it.
await rm("dist/.build-config.json");
console.log("Vercel static output checked and prepared.");
