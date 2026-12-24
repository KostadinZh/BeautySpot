export function securityHeaders({
  supabaseUrl = "",
  captcha = false,
  development = false,
} = {}) {
  let connect = "";
  try {
    const url = new URL(supabaseUrl);
    if (
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname))
    ) {
      connect = " " + url.origin + " " + url.origin.replace(/^http/, "ws");
    }
  } catch {
    /* No configured backend. */
  }
  const challenge = captcha ? " https://challenges.cloudflare.com" : "";
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'" + (development ? " 'unsafe-inline'" : "") + challenge,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'" +
      connect +
      (development ? " ws://localhost:* ws://127.0.0.1:*" : "") +
      challenge,
    "frame-src 'self'" + challenge,
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
}
