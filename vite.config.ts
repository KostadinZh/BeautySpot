import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { securityHeaders } from "./server/security.mjs";
import { isPublicSupabaseConfig } from "./src/security";
import { siteOrigin } from "./src/seo";
import { prerender } from "./server/prerender";
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Preview deployments must stay out of search results even if a production
  // SITE_URL was accidentally copied into their environment.
  const previewDeployment = process.env.VERCEL_ENV === "preview";
  const origin = siteOrigin(previewDeployment ? "" : env.SITE_URL);
  const url = env.VITE_SUPABASE_URL || "";
  const key = env.VITE_SUPABASE_ANON_KEY || "";
  if (previewDeployment && (url || key) && process.env.ALLOW_PREVIEW_SUPABASE !== "1") {
    throw new Error("Preview Supabase access requires ALLOW_PREVIEW_SUPABASE=1 and a separate staging project.");
  }
  if ((url || key) && !isPublicSupabaseConfig(url, key)) {
    throw new Error(
      "Supabase requires a valid HTTPS URL and a publishable/anon key. Never use a secret or service-role key.",
    );
  }
  const headers = securityHeaders({
    supabaseUrl: url,
    captcha: Boolean(env.VITE_TURNSTILE_SITE_KEY),
    development: command === "serve",
  });
  return {
    plugins: [
      react(),
      prerender(origin, {
        supabaseUrl: url,
        captcha: Boolean(env.VITE_TURNSTILE_SITE_KEY),
      }),
    ],
    define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(origin) },
    server: { headers },
    preview: {
      headers: securityHeaders({
        supabaseUrl: url,
        captcha: Boolean(env.VITE_TURNSTILE_SITE_KEY),
      }),
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            "react-vendor": ["react", "react-dom", "react-router-dom"],
            "icons-vendor": ["lucide-react"],
            "auth-vendor": [
              "@supabase/supabase-js",
              "@marsidev/react-turnstile",
            ],
          },
        },
      },
    },
  };
});
