import { isIP } from "node:net";

// This protects the static server. Hosted Auth and database limits are configured separately.
export function createRateLimiter({ now = Date.now, maxKeys = 20000 } = {}) {
  const windows = new Map();
  let lastPrune = now();
  return (req, asset, trustProxy = false) => {
    const forwarded = req.headers["x-forwarded-for"];
    const ip =
      trustProxy && typeof forwarded === "string" && isIP(forwarded.trim())
        ? forwarded.trim()
        : req.socket.remoteAddress || "unknown";
    const time = now();
    const key = ip + (asset ? ":asset" : ":page");
    const limit = asset ? 1200 : 120;
    let entry = windows.get(key);
    if (!entry || time >= entry.until) {
      if (!entry && windows.size >= maxKeys) {
        if (time - lastPrune >= 60000) {
          for (const [k, v] of windows) if (time >= v.until) windows.delete(k);
          lastPrune = time;
        }
        if (windows.size >= maxKeys) return false;
      }
      entry = { count: 0, until: time + 60000 };
      windows.set(key, entry);
    }
    entry.count++;
    return entry.count <= limit;
  };
}
