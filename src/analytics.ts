import { storage, supabase } from "./data";

type Event = "sign_up" | "demo_booking";
export function analyticsAllowed(userId: string) {
  return storage.get<boolean>("analytics_consent_v1:" + userId, false) === true;
}
export function setAnalyticsConsent(userId: string, allowed: boolean) {
  storage.set("analytics_consent_v1:" + userId, allowed);
  if (!allowed && storage.get("analytics_pending_v1", "") === userId)
    storage.remove("analytics_pending_v1");
}
export async function recordEvent(
  userId: string,
  event: Event,
): Promise<boolean> {
  if (!supabase || !analyticsAllowed(userId)) return false;
  try {
    const { error } = await supabase.rpc("record_beautyspot_event", {
      p_user_id: userId,
      p_event: event,
    });
    return !error;
  } catch {
    return false;
  }
}
export function finishPendingSignup(userId: string) {
  if (storage.get("analytics_pending_v1", "") !== userId) return;
  storage.remove("analytics_pending_v1");
  void recordEvent(userId, "sign_up");
}
