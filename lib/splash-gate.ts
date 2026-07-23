"use client";

import { useState } from "react";
import { isStandalone } from "@/lib/install-prompt";
import { useHasMounted } from "@/lib/use-has-mounted";

// Cold-start / warm-start launch splash. "Cold start" = a real page load
// (first install, or the OS silently reloading a previously-killed
// background tab); "warm start" = the app resumed from background without
// reloading (app-switcher resume, bfcache restore). Neither case needs
// explicit detection here: a warm start never remounts this hook, so it
// simply never re-fires for one. The only job of the persisted flag below
// is picking which clip plays on a genuine cold start.
// See docs/superpowers/specs/2026-07-22-pwa-launch-splash-design.md.

export const LAUNCHED_BEFORE_KEY = "dw:app-launched-before:v1";

export const FULL_CLIP_SRC = "/launch-splash-full.mp4";
export const SHORT_CLIP_SRC = "/launch-splash-short.mp4";

// Unlike lib/pwa-gate.ts's timestamp-based DISMISS_KEY (a 7-day window),
// this flag is permanent — there's no expiry to check, so a plain boolean
// string is enough.
export function hasLaunchedBefore(): boolean {
  try {
    return window.localStorage.getItem(LAUNCHED_BEFORE_KEY) === "true";
  } catch {
    return false;
  }
}

export function markLaunchedBefore(): void {
  try {
    window.localStorage.setItem(LAUNCHED_BEFORE_KEY, "true");
  } catch {
    /* storage unavailable — next cold start will just show the full clip again */
  }
}

export interface SplashGateState {
  open: boolean;
  videoSrc: string;
  dismiss: () => void;
}

export function useSplashGate(): SplashGateState {
  const mounted = useHasMounted();
  const [dismissed, setDismissed] = useState(false);
  // Resolved once, at first render, so the clip choice can't change
  // mid-playback if something else writes the flag concurrently.
  const [videoSrc] = useState(() => (hasLaunchedBefore() ? SHORT_CLIP_SRC : FULL_CLIP_SRC));

  // Fires on dismiss (video end or tap-to-skip), not on mount: if the very
  // first cold start is interrupted before either happens, the device is
  // still "not yet launched" and gets the full clip again next time — the
  // more graceful failure than marking a launch nobody actually saw.
  const dismiss = () => {
    setDismissed(true);
    markLaunchedBefore();
  };

  const open = mounted && !dismissed && isStandalone();
  return { open, videoSrc, dismiss };
}
