import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isPublicSupabaseConfig } from "./security";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const supabase: SupabaseClient | null = isPublicSupabaseConfig(url, key)
  ? createClient(url!, key!)
  : null;
export const storage = {
  removeAccount(userId: string) {
    try {
      const exact = new Set([
        `beautyspot:account_v2:${userId}`,
        `beautyspot:conflict_backup_v1:${userId}`,
        `beautyspot:analytics_consent_v1:${userId}`,
        `beautyspot:reviews_v2:${userId}`,
      ]);
      const draftPrefix = `beautyspot:booking_draft_v1:${userId}:`;
      for (const key of Object.keys(localStorage)) {
        if (exact.has(key) || key.startsWith(draftPrefix))
          localStorage.removeItem(key);
      }
      if (
        localStorage.getItem("beautyspot:analytics_pending_v1") ===
        JSON.stringify(userId)
      )
        localStorage.removeItem("beautyspot:analytics_pending_v1");
    } catch {
      /* Browser storage may be unavailable. */
    }
  },
  remove(key: string) {
    try {
      localStorage.removeItem(`beautyspot:${key}`);
    } catch {
      /* Storage may be unavailable. */
    }
  },
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(`beautyspot:${key}`);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T) {
    try {
      localStorage.setItem(`beautyspot:${key}`, JSON.stringify(value));
    } catch {
      // The app remains usable when browser storage is unavailable or full.
    }
  },
};
