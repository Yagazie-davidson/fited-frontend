"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useOnline } from "./use-online";
import {
  clearConnectivityOverride,
  getConnectivityOverride,
  subscribeConnectivityOverride,
} from "./connectivity-store";

// Combines the raw browser signal (use-online.ts) with the manual override a
// successful pull-to-refresh probe can set (lib/connectivity-store.ts).
// Reading `online` alone is one-directional by design (spec decision): a
// confirmed override can only ever make this MORE permissive (true), never
// hide a genuine disconnect — the override itself resets the instant the
// browser's own `offline` event fires, which this hook is the one place
// wiring up.
export function useConnectivity(): boolean {
  const online = useOnline();
  const overridden = useSyncExternalStore(subscribeConnectivityOverride, getConnectivityOverride, () => false);

  useEffect(() => {
    window.addEventListener("offline", clearConnectivityOverride);
    return () => window.removeEventListener("offline", clearConnectivityOverride);
  }, []);

  return online || overridden;
}
