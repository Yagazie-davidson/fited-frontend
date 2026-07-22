"use client";

import { useState, useSyncExternalStore } from "react";
import { isStandalone } from "@/lib/install-prompt";

// First-load push into the installed PWA. `isStandalone`/`isIos` live in
// lib/install-prompt.ts and are reused here rather than duplicated.

export const DISMISS_KEY = "dw:pwa-gate-dismissed:v1";
export const DISMISS_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // owner decision: 7 days

// localStorage can throw (Safari private mode, storage disabled). Every access
// is guarded; a failure degrades to "not dismissed" (wall shows), and the
// in-memory dismissal in useGateState still lets the user through for the
// session.
export function dismissGate(): void {
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* storage unavailable — in-memory dismissal still applies this session */
  }
}

export function isGateDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_WINDOW_MS;
  } catch {
    return false;
  }
}

// Coarse device classification. UA is the primary signal; a coarse pointer is
// a secondary hint for touch devices with an atypical UA. iPadOS masquerading
// as macOS falls through to "desktop" and gets the QR wall — an acceptable
// edge (spec §4).
export function isMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  if (/iphone|ipad|ipod|android|mobile/i.test(navigator.userAgent)) return true;
  return typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true;
}

export function isDesktop(): boolean {
  return !isMobile();
}

export interface GateState {
  open: boolean;
  dismiss: () => void;
}

// SSR/first-client-render both report `false` (keeps hydration output
// identical); React then reconciles to the real `true` snapshot in a single
// post-hydration pass — the standard useSyncExternalStore "has mounted" idiom,
// already used the same way in lib/install-prompt.ts's useInstallPrompt.
function useHasMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function useGateState(): GateState {
  const mounted = useHasMounted();
  // Lazy initializer: reads localStorage once, on first render, rather than
  // in a post-mount effect. Safe for hydration — `mounted` above already
  // forces `open` to false for the whole hydrating pass, regardless of what
  // this reads on the client's first render.
  const [dismissed, setDismissed] = useState(() => isGateDismissed());

  const dismiss = () => {
    setDismissed(true); // immediate, works even if storage throws below
    dismissGate();
  };

  const open = mounted && !dismissed && !isStandalone();
  return { open, dismiss };
}
