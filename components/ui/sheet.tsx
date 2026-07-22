"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";

// A draggable bottom sheet (spec §7.4). Motion contract:
//  - default spring is bounce:0 (critically damped, no overshoot),
//  - drag tracks the finger 1:1, and on release the COMMIT-vs-CANCEL decision
//    uses velocity + offset (a fast flick down dismisses even from near the top;
//    a slow small drag springs back),
//  - reduced-motion swaps the slide/drag for a plain opacity cross-fade.
// The scrim dims the background to focus the task; Escape and scrim-click close.

const DRAG_CLOSE_OFFSET = 120; // px dragged down past which we dismiss
const DRAG_CLOSE_VELOCITY = 500; // px/s downward flick that dismisses regardless of offset

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Sheet({ open, onClose, title, children }: SheetProps) {
  const shouldReduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // Move focus into the sheet once, when it opens, so keyboard users land on
  // the dialog — and back to whatever opened it on close (M6 a11y pass), so
  // they aren't dumped at the top of the document. Keyed on `open` ALONE —
  // depending on `onClose` (a fresh identity each render) would re-focus on
  // every keystroke and steal focus from inputs inside the sheet.
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      panelRef.current?.focus();
      return;
    }
    openerRef.current?.focus();
    openerRef.current = null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  function handleDragEnd(_event: unknown, info: PanInfo) {
    if (info.offset.y > DRAG_CLOSE_OFFSET || info.velocity.y > DRAG_CLOSE_VELOCITY) {
      onClose();
    }
  }

  // Portalled to <body> — a trigger can live anywhere (e.g. the sticky
  // header capsule, which sets backdrop-filter), and any ancestor with a
  // filter/backdrop-filter/transform establishes its own containing block for
  // `position: fixed` descendants. Left un-portalled, the sheet would anchor
  // to that ancestor's small box instead of the real viewport.
  return typeof document === "undefined" ? null : createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <motion.div
            data-testid="sheet-scrim"
            onClick={onClose}
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-lg bg-surface-elevated shadow-2xl focus:outline-none"
            initial={shouldReduceMotion ? { opacity: 0 } : { y: "100%" }}
            animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { y: "100%" }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
            drag={shouldReduceMotion ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={shouldReduceMotion ? undefined : handleDragEnd}
          >
            <div className="flex items-center justify-between px-5 pb-2 pt-3">
              {/* Grab handle — visual affordance that the sheet is draggable. */}
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-border-hairline"
              />
              <h2 id={titleId} className="mt-3 text-h2 font-semibold text-text-primary">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="dw-focus mt-3 rounded-full p-1 text-text-secondary"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M5 5l10 10M15 5L5 15"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto px-5 pb-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
