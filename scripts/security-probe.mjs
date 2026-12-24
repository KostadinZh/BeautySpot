import assert from "node:assert/strict";
import http from "node:http";
import { createAppServer } from "../server/start.mjs";
import { readFile } from "node:fs/promises";

// No target argument is accepted. All traffic stays on an ephemeral loopback port.
const config = JSON.parse(await readFile("dist/.build-config.json", "utf8"));
const servers = [];
async function start(options) {
  const server = createAppServer(options);
  servers.push(server);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return server.address().port;
}
function request(port, path, { method = "GET", headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: "127.0.0.1", port, path, method, headers, timeout: 5000 },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          if (body.length < 100000) body += chunk;
        });
        res.on("end", () =>
          resolve({ status: res.statusCode, headers: res.headers, body }),
        );
      },
    );
    req.on("timeout", () => req.destroy(new Error("Local request timed out")));
    req.on("error", reject);
    req.end();
  });
}
try {
  const port = await start({ config: { ...config, origin: "" } });
  const home = await request(port, "/");
  assert.equal(home.status, 200);
  for (const header of [
    "content-security-policy",
    "x-content-type-options",
    "x-frame-options",
    "referrer-policy",
    "permissions-policy",
  ])
    assert.ok(home.headers[header], "missing " + header);
  assert.match(
    home.headers["content-security-policy"],
    /frame-ancestors 'none'/,
  );
  assert.doesNotMatch(home.headers["content-security-policy"], /unsafe-eval/);
  const paths = [
    "/.env.local",
    "/.build-config.json",
    "/package.json",
    "/.git/config",
    "/assets/..%2f.build-config.json",
    "/images/%2e%2e%2f.env.local",
    "/assets/%5c..%5c.build-config.json",
    "/assets/%00x",
    "/%E0%A4%A",
    "/salon/unknown",
    "/book/unknown",
    "/api/admin",
    "/%D0%B1/",
    "/%2fevil.example/",
    "//evil.example/",
  ];
  for (const path of paths) {
    const response = await request(port, path);
    assert.ok(
      [400, 404, 308].includes(response.status),
      path + " returned " + response.status,
    );
    if (response.status === 308)
      assert.match(response.headers.location, /^\/(?!\/)/);
  }
  for (const method of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS"])
    assert.equal((await request(port, "/", { method })).status, 405, method);
  assert.equal((await request(port, "/", { method: "HEAD" })).body, "");
  const privatePage = await request(port, "/profile");
  assert.match(privatePage.headers["x-robots-tag"], /noindex/);
  // Bounded burst, 12 concurrent requests, 180 total. Spoofed forwarding is ignored.
  const statuses = [];
  for (let batch = 0; batch < 15; batch++) {
    const responses = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        request(port, "/", {
          headers: { "x-forwarded-for": "192.0.2." + (i + 1) },
        }),
      ),
    );
    statuses.push(...responses.map((r) => r.status));
  }
  assert.ok(statuses.includes(200));
  assert.ok(statuses.includes(429));
  assert.ok(
    statuses.every((s) => s === 200 || s === 429),
    "unexpected burst response",
  );
  const normalized = await start({ config: { ...config, origin: "" } });
  const bypass = [];
  for (let batch = 0; batch < 11; batch++) {
    const responses = await Promise.all(
      Array.from({ length: 12 }, () => request(normalized, "/assets/../")),
    );
    bypass.push(...responses.map((r) => r.status));
  }
  assert.ok(bypass.includes(429), "normalized paths must use the page limit");
  assert.ok(bypass.filter((s) => s === 200).length <= 120);
  const proxy = await start({
    config: { ...config, origin: "https://beautyspot-test.invalid" },
    trustProxy: true,
  });
  assert.equal(
    (await request(proxy, "/", { headers: { "x-forwarded-proto": "https" } }))
      .status,
    308,
  );
  assert.equal(
    (
      await request(proxy, "/", {
        headers: { host: "beautyspot-test.invalid" },
      })
    ).status,
    400,
  );
  const secure = await request(proxy, "/", {
    headers: { host: "beautyspot-test.invalid", "x-forwarded-proto": "https" },
  });
  assert.equal(secure.status, 200);
  assert.ok(secure.headers["strict-transport-security"]);
  console.log(
    "Local security probe passed. Burst responses " +
      JSON.stringify({
        accepted: statuses.filter((s) => s === 200).length,
        limited: statuses.filter((s) => s === 429).length,
        concurrency: 12,
      }),
  );
} finally {
  await Promise.all(
    servers.map((server) => new Promise((resolve) => server.close(resolve))),
  );
}
