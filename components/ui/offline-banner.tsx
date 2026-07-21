"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useConnectivity } from "@/lib/use-connectivity";

// Floating "glass" status pill (M6 contract: read-only offline — browsing
// works from the persisted caches, mutations fail with an offline message).
// Anchored top-center in the same dw-glass material as the tab bar / sticky
// headers, rather than a flush hairline strip, so it reads as transient
// floating status and content can scroll under it instead of being pushed
// down. The wrapper stays mounted at all times so AnimatePresence can run
// the exit transition when connectivity returns; only the pill itself is
// conditional. Enter/exit share the same path (fades in/out along the same
// vertical offset) per spatial consistency; reduced motion swaps the slide
// for a plain cross-fade.
//
// `useConnectivity` (not the raw useOnline) so a successful pull-to-refresh
// probe (components/ui/pull-to-refresh.tsx) can dismiss this even if
// navigator.onLine/the browser's online event hasn't caught up yet.
export function OfflineBanner() {
  const online = useConnectivity();
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
      <AnimatePresence>
        {!online && (
          <motion.div
            role="status"
            aria-live="polite"
            className="dw-glass pointer-events-auto flex max-w-xs items-start gap-2.5 rounded-[var(--radius-xl)] px-4 py-3 shadow-float"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
          >
            <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-text-primary" />
            <div className="flex flex-col gap-0.5">
              <p className="text-small font-medium text-text-primary">Viewing offline wardrobe.</p>
              <p className="text-small text-text-secondary">Changes will sync when connected.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
