// Only publishable keys belong in a Vite bundle. This is a guardrail, not a secret store.
export function isPublicSupabaseConfig(
  url: string | undefined,
  key: string | undefined,
): boolean {
  if (!url || !key || key.startsWith("sb_secret_")) return false;
  try {
    const parsed = new URL(url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      !(parsed.protocol === "https:" || (local && parsed.protocol === "http:"))
    )
      return false;
    if (key.startsWith("sb_publishable_")) return true;
    const parts = key.split(".");
    if (parts.length !== 3) return false;
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    ) as { role?: string };
    return payload.role === "anon";
  } catch {
    return false;
  }
}

export function validPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 128 && /\S/.test(password);
}

export function isAgeEligible(month: string, now = new Date()): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return false;
  const year = Number(match[1]);
  const m = Number(match[2]);
  if (year < 1900 || m < 1 || m > 12) return false;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);
  const currentYear = Number(parts.find((p) => p.type === "year")?.value);
  const currentMonth = Number(parts.find((p) => p.type === "month")?.value);
  return (currentYear - year) * 12 + currentMonth - m > 14 * 12;
}
