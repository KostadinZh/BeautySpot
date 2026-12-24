import http from "node:http";
import https from "node:https";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { securityHeaders } from "./security.mjs";
import { createRateLimiter } from "./rate-limit.mjs";

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
};
const privatePath =
  /^\/(?:account|reset-password|profile|my-bookings|favorites|for-salons|owner\/dashboard|book\/[^/]+|salon\/demo-[0-9]{10,16})\/?$/;
const notFound =
  '<!doctype html><html lang="bg"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Страницата не е намерена — BeautySpot</title><main><h1>Страницата не е намерена</h1><p>Потърси салон или се върни към началото.</p><form action="/"><label>Търсене <input name="q"></label><button>Търси</button></form><p><a href="/">Начало</a> · <a href="/my-bookings">Моите часове</a></p></main></html>';

export function createAppServer({
  root = resolve("dist"),
  config,
  trustProxy = false,
  tls,
} = {}) {
  const rateLimit = createRateLimiter();
  const headers = securityHeaders({
    supabaseUrl: config?.supabaseUrl || "",
    captcha: Boolean(config?.captcha),
  });
  const handler = async (req, res) => {
    for (const [key, value] of Object.entries(headers))
      res.setHeader(key, value);
    if (
      config?.origin &&
      (tls || (trustProxy && req.headers["x-forwarded-proto"] === "https"))
    )
      res.setHeader("Strict-Transport-Security", "max-age=31536000");
    const send = (status, type, body) => {
      res.writeHead(status, { "Content-Type": type });
      res.end(req.method === "HEAD" ? undefined : body);
    };
    let url, path;
    try {
      if (!req.url?.startsWith("/") || req.url.startsWith("//"))
        throw Error("Invalid request target");
      url = new URL(req.url, "http://localhost");
      path = decodeURIComponent(url.pathname);
    } catch {
      // Invalid targets still consume the page request budget.
    }
    // Classify the normalized path, not the raw request target.
    const asset = Boolean(path && /^(?:\/assets\/|\/images\/)/.test(path));
    if (!rateLimit(req, asset, trustProxy)) {
      res.setHeader("Retry-After", "60");
      send(429, "text/plain; charset=utf-8", "Too many requests");
      return;
    }
    if (!["GET", "HEAD"].includes(req.method)) {
      res.setHeader("Allow", "GET, HEAD");
      send(405, "text/plain", "Method not allowed");
      return;
    }
    if (!url || path === undefined) {
      send(400, "text/plain", "Bad request");
      return;
    }
    if (
      path.startsWith("//") ||
      path.includes("\\") ||
      path.includes("\0") ||
      path.split("/").some((part) => part.startsWith("."))
    ) {
      send(404, "text/html; charset=utf-8", notFound);
      return;
    }
    if (
      config?.origin &&
      !tls &&
      trustProxy &&
      req.headers["x-forwarded-proto"] !== "https"
    ) {
      if (req.headers["x-forwarded-proto"] !== "http") {
        send(400, "text/plain", "Invalid proxy protocol");
        return;
      }
      res.writeHead(308, {
        Location: config.origin + url.pathname + url.search,
      });
      res.end();
      return;
    }
    if (config?.origin && req.headers.host !== new URL(config.origin).host) {
      res.writeHead(308, {
        Location: config.origin + url.pathname + url.search,
      });
      res.end();
      return;
    }
    const clean = path.replace(/\/+$/, "") || "/";
    if (path !== clean && clean !== "/") {
      // Use the encoded URL path so decoded slashes or Unicode cannot become
      // a protocol-relative redirect or an invalid HTTP header.
      const location = url.pathname.replace(/\/+$/, "") || "/";
      res.writeHead(308, { Location: location + url.search });
      res.end();
      return;
    }
    const isPublic = config?.publicPaths?.includes(clean);
    let file;
    if (isPublic)
      file = join(
        root,
        clean === "/" ? "index.html" : clean.slice(1) + "/index.html",
      );
    else if (privatePath.test(clean)) {
      if (
        clean.startsWith("/book/") &&
        !config?.publicPaths?.includes("/salon/" + clean.slice(6)) &&
        !/^\/book\/demo-[0-9]{10,16}$/.test(clean)
      ) {
        send(404, "text/html; charset=utf-8", notFound);
        return;
      }
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      file = join(root, "index.html");
    } else if (
      path.startsWith("/assets/") ||
      path.startsWith("/images/") ||
      [
        "/robots.txt",
        "/sitemap.xml",
        "/favicon.ico",
        "/favicon.svg",
        "/icon-192.png",
        "/icon-512.png",
      ].includes(path)
    ) {
      file = resolve(root, "." + path);
    } else {
      send(404, "text/html; charset=utf-8", notFound);
      return;
    }
    if (!file.startsWith(resolve(root) + sep)) {
      send(404, "text/html; charset=utf-8", notFound);
      return;
    }
    try {
      const info = await stat(file);
      if (!info.isFile()) throw Error("not a file");
      const data = await readFile(file);
      if (path.startsWith("/assets/"))
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      else if (path.startsWith("/images/"))
        res.setHeader("Cache-Control", "public, max-age=86400");
      else res.setHeader("Cache-Control", "no-cache");
      send(200, mime[extname(file)] || "application/octet-stream", data);
    } catch {
      send(404, "text/html; charset=utf-8", notFound);
    }
  };
  const safeHandler = (req, res) => {
    handler(req, res).catch(() => {
      // Do not log URLs, headers, IP addresses, tokens or user data.
      console.error(JSON.stringify({ event: "http_error", status: 500 }));
      if (!res.headersSent)
        res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("Internal server error");
    });
  };
  const server = tls
    ? https.createServer(tls, safeHandler)
    : http.createServer(safeHandler);
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.keepAliveTimeout = 5000;
  server.maxHeadersCount = 50;
  return server;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const config = JSON.parse(await readFile("dist/.build-config.json", "utf8"));
  const trustProxy = process.env.TRUST_PROXY === "1";
  const tls =
    process.env.TLS_CERT_FILE && process.env.TLS_KEY_FILE
      ? {
          cert: await readFile(process.env.TLS_CERT_FILE),
          key: await readFile(process.env.TLS_KEY_FILE),
        }
      : undefined;
  if (config.origin && !trustProxy && !tls)
    throw Error(
      "Set TRUST_PROXY=1 behind a trusted TLS proxy or configure TLS_CERT_FILE and TLS_KEY_FILE.",
    );
  if (process.env.NODE_ENV === "production" && !config.origin)
    throw Error("Build with SITE_URL before production deployment.");
  const port = Number(process.env.PORT || 4173);
  createAppServer({ config, trustProxy, tls }).listen(
    port,
    process.env.HOST || "127.0.0.1",
    () => console.log("BeautySpot listening on port " + port),
  );
}
