import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { User } from "@supabase/supabase-js";
import { storage, supabase } from "./data";
import type { Booking } from "./booking";

type CustomerData = { bookings: Booking[]; favorites: string[] };
type Cache = CustomerData & { dirty: boolean };
type Status = "guest" | "loading" | "ready" | "unavailable";
type State = Cache & { scope: string; status: Status; revision: number };
const empty = (): CustomerData => ({ bookings: [], favorites: [] });
const guestData = (): CustomerData => ({
  bookings: storage.get("bookings_v2", []),
  favorites: storage.get("favorites_v2", []),
});

export function useCustomerData(user: User | null) {
  const scope = user?.id || "guest";
  const [state, setState] = useState<State>(() => ({
    ...guestData(),
    scope: "guest",
    status: "guest",
    dirty: false,
    revision: 0,
  }));
  const [attempt, setAttempt] = useState(0);
  const writes = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const retry = () => setAttempt((value) => value + 1);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, []);

  useEffect(() => {
    if (scope === "guest" || !supabase) {
      setState({
        ...guestData(),
        scope: "guest",
        status: "guest",
        dirty: false,
        revision: 0,
      });
      return;
    }
    const client = supabase;
    const cached = storage.get<Cache | null>("account_v2:" + scope, null);
    setState({
      ...(cached || empty()),
      scope,
      status: "loading",
      dirty: cached?.dirty || false,
      revision: 0,
    });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    let active = true;
    async function load() {
      try {
        const { data, error } = await client
          .from("customer_data")
          .select("bookings,favorites")
          .eq("user_id", scope)
          .abortSignal(controller.signal)
          .maybeSingle();
        if (!active) return;
        if (error) throw error;
        const remote: CustomerData = {
          bookings: Array.isArray(data?.bookings)
            ? (data.bookings as Booking[])
            : [],
          favorites: Array.isArray(data?.favorites)
            ? (data.favorites as string[])
            : [],
        };
        // Pending local edits, including deletions, take precedence on retry.
        const restored = cached?.dirty
          ? cached
          : data
            ? remote
            : cached || guestData();
        setState({
          ...restored,
          scope,
          status: "ready",
          dirty: Boolean(cached?.dirty || !data),
          revision: 0,
        });
      } catch {
        if (active)
          setState({
            ...(cached || empty()),
            scope,
            status: "unavailable",
            dirty: cached?.dirty || false,
            revision: 0,
          });
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [scope, attempt]);

  useEffect(() => {
    if (state.scope !== scope || state.status === "loading") return;
    if (scope === "guest") {
      storage.set("bookings_v2", state.bookings);
      storage.set("favorites_v2", state.favorites);
    } else {
      storage.set("account_v2:" + scope, {
        bookings: state.bookings,
        favorites: state.favorites,
        dirty: state.dirty,
      });
    }
  }, [state, scope]);

  useEffect(() => {
    if (
      !supabase ||
      scope === "guest" ||
      state.scope !== scope ||
      state.status !== "ready" ||
      !state.dirty
    )
      return;
    const client = supabase;
    let active = true;
    writes.current = writes.current
      .catch(() => {})
      .then(async () => {
        if (!active) return;
        try {
          const { error } = await client.from("customer_data").upsert(
            {
              user_id: scope,
              bookings: state.bookings,
              favorites: state.favorites,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" },
          );
          if (error) throw error;
          if (active)
            setState((current) =>
              current.scope === scope && current.revision === state.revision
                ? { ...current, dirty: false }
                : current,
            );
        } catch {
          if (active)
            setState((current) =>
              current.scope === scope
                ? { ...current, status: "unavailable" }
                : current,
            );
        }
      });
    return () => {
      active = false;
    };
  }, [scope, state]);

  const setBookings: Dispatch<SetStateAction<Booking[]>> = useCallback(
    (update) => {
      setState((current) =>
        current.scope !== scope || current.status === "loading"
          ? current
          : {
              ...current,
              bookings:
                typeof update === "function"
                  ? update(current.bookings)
                  : update,
              dirty: scope !== "guest",
              revision: current.revision + 1,
            },
      );
    },
    [scope],
  );
  const setFavorites: Dispatch<SetStateAction<string[]>> = useCallback(
    (update) => {
      setState((current) =>
        current.scope !== scope || current.status === "loading"
          ? current
          : {
              ...current,
              favorites:
                typeof update === "function"
                  ? update(current.favorites)
                  : update,
              dirty: scope !== "guest",
              revision: current.revision + 1,
            },
      );
    },
    [scope],
  );
  const current =
    state.scope === scope ? state : { ...empty(), status: "loading" as const };
  const retrySync = useCallback(() => setAttempt((value) => value + 1), []);
  return {
    bookings: current.bookings,
    favorites: current.favorites,
    setBookings,
    setFavorites,
    syncStatus: current.status,
    retrySync,
  };
}
