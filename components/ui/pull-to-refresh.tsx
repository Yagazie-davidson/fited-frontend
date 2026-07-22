"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useAnimation,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import { confirmOnline } from "@/lib/connectivity-store";

// Global drag-down-to-refresh gesture (mobile-first PWA; touch only — a
// mouse-drag equivalent isn't a real desktop pattern, so none is offered).
// Mounted once in app-chrome.tsx alongside OfflineBanner/TabBar. Two
// independent effects on commit: refetch whatever queries are active on the
// current page (best-effort data refresh — a no-op on pages with none, e.g.
// Account), and probe GET /v1/me as a dedicated connectivity check, reusing
// the same endpoint lib/session.ts already calls server-side and the same
// apiRequest wrapper lib/wardrobe-api.ts already uses — no backend changes.
// A successful probe calls confirmOnline() (lib/connectivity-store.ts), which
// the offline pill trusts even if navigator.onLine hasn't noticed
// reconnection yet.
//
// Gesture handoff is deliberately NOT "start dragging on pointerdown at
// scrollY 0" — that would hijack every tap and upward scroll made from the
// top of any page. Instead a window-level pointermove listener waits for a
// small (10px) NET DOWNWARD movement before calling dragControls.start(),
// matching apple-design's hysteresis guidance. Downward-at-scrollTop has no
// native scroll meaning (a normal "scroll down the page" swipe moves the
// finger UP), so this can never misfire on real scrolling.
//
// Unlike sheet.tsx, drag is NOT disabled under reduced motion: 1:1 drag
// tracking follows the user's own input rather than autoplaying, so it isn't
// the kind of motion that setting guards against, and there's no alternate
// (button/keyboard) affordance to fall back to the way Sheet has Escape/close.
// Reduced motion instead simplifies the settle animations (short linear
// instead of spring) and drops the spinner's continuous rotation.

const HYSTERESIS_PX = 10;
const COMMIT_OFFSET_PX = 80;
const COMMIT_VELOCITY_PX_S = 400;
const LOADING_Y = 56;
const RING_FULL_Y = 70;
// window.scrollY is rarely an exact integer 0 at rest on mobile — Safari's
// collapsing URL bar, subpixel layout, and elastic-bounce residue all leave
// it slightly non-zero (or briefly negative). A strict `=== 0` check drops
// the gesture the moment any of that happens, which is why the pull-down
// used to feel like it "sometimes just doesn't respond." A small tolerance
// (and treating negative overscroll as still-at-top) fixes that.
const SCROLL_TOP_TOLERANCE_PX = 2;

/** Pure so it's directly testable without simulating a real Framer drag. */
export function shouldCommitPull(offsetY: number, velocityY: number): boolean {
  return offsetY > COMMIT_OFFSET_PX || velocityY > COMMIT_VELOCITY_PX_S;
}

/** Pure so it's directly testable without simulating a real Framer drag. */
export function isAtScrollTop(scrollY: number): boolean {
  return scrollY <= SCROLL_TOP_TOLERANCE_PX;
}

/** Pure so it's directly testable without simulating a real Framer drag. */
export function shouldHandoffToDrag(dx: number, dy: number): boolean {
  return dy >= HYSTERESIS_PX && Math.abs(dy) >= Math.abs(dx);
}

export function PullToRefresh() {
  const queryClient = useQueryClient();
  const shouldReduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const controls = useAnimation();
  const [refreshing, setRefreshing] = useState(false);
  const trackingRef = useRef<{ pointerId: number; startX: number; startY: number; handedOff: boolean } | null>(
    null,
  );

  const opacity = useTransform(y, [0, 20], [0, 1]);
  const scale = useTransform(y, [0, 20], [0.7, 1]);
  const ringProgress = useTransform(y, [0, RING_FULL_Y], [0, 1]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (event.pointerType !== "touch" || refreshing || trackingRef.current || !isAtScrollTop(window.scrollY)) return;
      trackingRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, handedOff: false };
    }

    function onPointerMove(event: PointerEvent) {
      const tracking = trackingRef.current;
      if (!tracking || tracking.pointerId !== event.pointerId || tracking.handedOff) return;
      if (!isAtScrollTop(window.scrollY)) {
        trackingRef.current = null;
        return;
      }
      const dx = event.clientX - tracking.startX;
      const dy = event.clientY - tracking.startY;
      if (!shouldHandoffToDrag(dx, dy)) return;
      tracking.handedOff = true;
      dragControls.start(event, { snapToCursor: false });
    }

    function onPointerEnd(event: PointerEvent) {
      if (trackingRef.current?.pointerId === event.pointerId) trackingRef.current = null;
    }

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
    };
  }, [dragControls, refreshing]);

  async function handleDragEnd(_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    trackingRef.current = null;
    const settleTransition = shouldReduceMotion
      ? { duration: 0.15 }
      : ({ type: "spring", bounce: 0, duration: 0.4 } as const);

    if (!shouldCommitPull(info.offset.y, info.velocity.y)) {
      void controls.start({ y: 0 }, settleTransition);
      return;
    }

    setRefreshing(true);
    await controls.start({ y: LOADING_Y }, settleTransition);

    const [probe] = await Promise.allSettled([
      apiRequest("/api/v1/me"),
      queryClient.refetchQueries({ type: "active" }),
    ]);
    if (probe.status === "fulfilled" && probe.value.ok) confirmOnline();

    setRefreshing(false);
    void controls.start({ y: 0 }, settleTransition);
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center pt-[calc(env(safe-area-inset-top)+8px)]">
      <motion.div
        // Purely gestural/visual — no text content, and the gesture itself
        // is touch-only (no keyboard/screen-reader path triggers it), so
        // there's nothing meaningful to announce. The refreshed data itself
        // is what matters for a11y, and that's conveyed wherever it renders.
        aria-hidden="true"
        drag="y"
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.55 }}
        onDragEnd={handleDragEnd}
        style={{ y, opacity, scale }}
        animate={controls}
        className="dw-glass pointer-events-none flex h-9 w-9 items-center justify-center rounded-full shadow-float"
      >
        {refreshing ? (
          <motion.span
            aria-hidden="true"
            animate={shouldReduceMotion ? undefined : { rotate: 360 }}
            transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
            className="block h-4 w-4 rounded-full border-2 border-text-primary/25 border-t-text-primary"
          />
        ) : (
          <ProgressRing progress={ringProgress} />
        )}
      </motion.div>
    </div>
  );
}

function ProgressRing({ progress }: { progress: MotionValue<number> }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.75" className="text-border-hairline" />
      <motion.circle
        cx="8"
        cy="8"
        r="6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="text-text-primary"
        style={{ pathLength: progress, rotate: -90, transformOrigin: "8px 8px" }}
      />
    </svg>
  );
}
