"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useOnline } from "./use-online";
import { apiRequest } from "./api-client";
import {
  clearConnectivityOverride,
  confirmOnline,
  getConnectivityOverride,
  subscribeConnectivityOverride,
} from "./connectivity-store";

// How often to re-probe while offline. navigator.onLine and the browser's
// online/offline events are sometimes slow — or on mobile/PWA, simply fail —
// to notice a real reconnection, and a user may never manage to trigger the
// pull-to-refresh probe either. Polling this same lightweight endpoint means
// the banner clears on its own rather than requiring a manual pull or a full
// page reload.
const RECONNECT_PROBE_INTERVAL_MS = 5_000;

// Combines the raw browser signal (use-online.ts) with the manual override a
// successful connectivity probe can set (lib/connectivity-store.ts) — either
// this hook's own background poll below, or a pull-to-refresh probe
// (components/ui/pull-to-refresh.tsx). Reading `online` alone is
// one-directional by design (spec decision): a confirmed override can only
// ever make this MORE permissive (true), never hide a genuine disconnect —
// the override itself resets the instant the browser's own `offline` event
// fires, which this hook is the one place wiring up.
export function useConnectivity(): boolean {
  const online = useOnline();
  const overridden = useSyncExternalStore(subscribeConnectivityOverride, getConnectivityOverride, () => false);
  const isOnline = online || overridden;

  useEffect(() => {
    window.addEventListener("offline", clearConnectivityOverride);
    return () => window.removeEventListener("offline", clearConnectivityOverride);
  }, []);

  useEffect(() => {
    if (isOnline) return;
    const id = window.setInterval(async () => {
      const result = await apiRequest("/api/v1/me");
      if (result.ok) confirmOnline();
    }, RECONNECT_PROBE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isOnline]);

  return isOnline;
}
