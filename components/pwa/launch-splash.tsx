"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useSplashGate } from "@/lib/splash-gate";

// First-load video splash for the installed PWA — cold-start only, always
// tap-to-skip (owner decision: no special-casing for prefers-reduced-motion
// here, unlike the rest of the PWA chrome). Mutually exclusive with PwaGate
// by construction: that gate requires !isStandalone(), this requires
// isStandalone(). See
// docs/superpowers/specs/2026-07-22-pwa-launch-splash-design.md.
export function LaunchSplash() {
  const { open, videoSrc, dismiss } = useSplashGate();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-testid="launch-splash"
          onClick={dismiss}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-surface"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <video
            src={videoSrc}
            autoPlay
            muted
            playsInline
            className="h-full w-full object-cover"
            onEnded={dismiss}
            onError={dismiss}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
