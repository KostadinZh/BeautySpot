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
type Cache = CustomerData & { dirty: boolean; version: number };
type Status = "guest" | "loading" | "ready" | "unavailable" | "conflict";
type Remote = CustomerData & { version: number };
type State = Cache & {
  scope: string;
  status: Status;
  revision: number;
  remote?: Remote;
};
const empty = (): CustomerData => ({ bookings: [], favorites: [] });
const guestData = (): CustomerData => ({
  bookings: storage.get("bookings_v2", []),
  favorites: storage.get("favorites_v2", []),
});
function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => JSON.stringify(k) + ":" + canonical(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(value) ?? "null";
}
function sameData(a: CustomerData, b: CustomerData) {
  return (
    canonical([a.bookings, a.favorites]) ===
    canonical([b.bookings, b.favorites])
  );
}
export function useCustomerData(user: User | null) {
  const scope = user?.id || "guest";
  const [state, setState] = useState<State>(() => ({
    ...guestData(),
    scope: "guest",
    status: "guest",
    dirty: false,
    version: -1,
    revision: 0,
  }));
  const [attempt, setAttempt] = useState(0);
  const inFlight = useRef(new Set<string>());
  useEffect(() => {
    const retry = () => setAttempt((n) => n + 1);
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
        version: -1,
        revision: 0,
      });
      return;
    }
    const client = supabase;
    const cached = storage.get<Cache | null>("account_v2:" + scope, null);
    const local: Cache = cached
      ? { ...cached, version: cached.version ?? -2 }
      : { ...empty(), dirty: false, version: -1 };
    setState({ ...local, scope, status: "loading", revision: 0 });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    let active = true;
    async function load() {
      try {
        const { data, error } = await client
          .from("customer_data")
          .select("bookings,favorites,version")
          .eq("user_id", scope)
          .abortSignal(controller.signal)
          .maybeSingle();
        if (!active) return;
        if (error) throw error;
        const remote: Remote = {
          bookings: Array.isArray(data?.bookings)
            ? (data.bookings as Booking[])
            : [],
          favorites: Array.isArray(data?.favorites)
            ? (data.favorites as string[])
            : [],
          version: data ? Number(data.version) : -1,
        };
        if (
          local.dirty &&
          local.version !== remote.version &&
          !sameData(local, remote)
        ) {
          setState({
            ...local,
            scope,
            status: "conflict",
            revision: 0,
            remote,
          });
        } else if (local.dirty && !sameData(local, remote)) {
          setState({ ...local, scope, status: "ready", revision: 0 });
        } else {
          setState({
            ...remote,
            scope,
            status: "ready",
            dirty: false,
            revision: 0,
          });
        }
      } catch {
        if (active)
          setState({ ...local, scope, status: "unavailable", revision: 0 });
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
        version: state.version,
      });
    }
  }, [state, scope]);
  useEffect(() => {
    if (
      !supabase ||
      scope === "guest" ||
      state.scope !== scope ||
      state.status !== "ready" ||
      !state.dirty ||
      inFlight.current.has(scope)
    )
      return;
    const client = supabase;
    const snapshot = state;
    inFlight.current.add(scope);
    async function save() {
      let version: number | null = null;
      let conflict = false;
      try {
        const { data, error } = await client.rpc("save_customer_data", {
          p_user_id: scope,
          p_expected_version: snapshot.version,
          p_bookings: snapshot.bookings,
          p_favorites: snapshot.favorites,
        });
        if (error) {
          conflict = error.code === "40001";
          throw error;
        }
        version = Number(data);
      } catch {
        /* Keep the local copy until a successful sync. */
      }
      inFlight.current.delete(scope);
      if (conflict) {
        setAttempt((n) => n + 1);
        return;
      }
      setState((current) => {
        if (current.scope !== scope || current.version !== snapshot.version)
          return current;
        if (version === null) return { ...current, status: "unavailable" };
        return {
          ...current,
          version,
          dirty: current.revision !== snapshot.revision,
        };
      });
    }
    void save();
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
  const resolveConflict = useCallback(
    (choice: "local" | "remote") => {
      setState((current) => {
        if (
          current.scope !== scope ||
          !current.remote ||
          current.status !== "conflict"
        )
          return current;
        storage.set("conflict_backup_v1:" + scope, {
          local: { bookings: current.bookings, favorites: current.favorites },
          remote: current.remote,
        });
        return {
          ...(choice === "local" ? current : current.remote),
          version: current.remote.version,
          scope,
          status: "ready",
          dirty: choice === "local",
          revision: current.revision + 1,
        };
      });
    },
    [scope],
  );
  const current =
    state.scope === scope ? state : { ...empty(), status: "loading" as const };
  return {
    bookings: current.bookings,
    favorites: current.favorites,
    setBookings,
    setFavorites,
    syncStatus: current.status,
    resolveConflict,
    conflictData:
      "remote" in current && current.remote
        ? {
            local: { bookings: current.bookings, favorites: current.favorites },
            remote: current.remote,
          }
        : null,
    retrySync: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
