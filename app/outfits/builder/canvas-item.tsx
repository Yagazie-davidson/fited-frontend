"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { animate, motion, useMotionValue } from "framer-motion";
import {
  centerToPixel,
  clampPos,
  deltaToCenter,
  itemBaseHalfDiagPx,
  ITEM_BASE_WIDTH_RATIO,
  scaleFromHandle,
  rotationFromHandle,
  type Box,
  type Point,
} from "@/lib/outfit-geometry";
import { dominantBlurDataUrl } from "@/components/ui/grid-tile";
import type { OutfitItemFacts } from "@/lib/outfit-types";
import type { Placement } from "./store";

// Near-critically damped (damping ≈ 2√stiffness): settles in ~0.4s with no
// overshoot — Arrange is button-triggered, so there's no gesture momentum to
// justify bounce. Springs re-target from the live value, which is what makes
// a mid-flight grab or a second Arrange seamless.
export const SETTLE_SPRING = { type: "spring", stiffness: 300, damping: 34 } as const;

export interface CanvasItemProps {
  placement: Placement;
  facts: OutfitItemFacts | undefined;
  box: Box;
  selected: boolean;
  reducedMotion: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
  onTransform: (patch: { scale?: number; rotation?: number }) => void;
  onRemove: () => void;
  onForward: () => void;
  onBackward: () => void;
}

export function CanvasItem({
  placement,
  facts,
  box,
  selected,
  reducedMotion,
  onSelect,
  onMove,
  onTransform,
  onRemove,
  onForward,
  onBackward,
}: CanvasItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  const missing = !facts || facts.deletedAt !== null;
  const isCutout = facts?.cutoutPublicId != null;
  const publicId = facts?.cutoutPublicId ?? (facts?.status === "READY" ? facts.originalPublicId : null);
  const label = facts?.name ?? "Outfit item";

  // Framer owns the whole transform. x/y absorb the live drag offset and reset
  // to 0 when the move commits into left/top; scale/rotate animate during
  // handle gestures and commit once on release. A raw style.transform string
  // here gets clobbered the moment Framer writes its own transform, and a drag
  // offset left in x/y after committing left/top applies the move twice.
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(placement.scale);
  const rotate = useMotionValue(placement.rotation);

  // Committed placement is the source of truth (undo/redo, load, Arrange);
  // spring the live values toward it outside a gesture — instantly under
  // reduced motion. A handle release commits scale.get()/rotate.get(), so its
  // spring target equals the current value and nothing visibly moves.
  useEffect(() => {
    if (reducedMotion) {
      scale.set(placement.scale);
      return;
    }
    const controls = animate(scale, placement.scale, SETTLE_SPRING);
    return () => controls.stop();
  }, [scale, placement.scale, reducedMotion]);
  useEffect(() => {
    if (reducedMotion) {
      rotate.set(placement.rotation);
      return;
    }
    const controls = animate(rotate, placement.rotation, SETTLE_SPRING);
    return () => controls.stop();
  }, [rotate, placement.rotation, reducedMotion]);

  // Reposition from outside a gesture (Arrange, undo/redo): left/top jump to
  // the new spot immediately, so start the visual from where it was — add the
  // old−new pixel delta onto the live offset — and spring home to 0 (FLIP).
  // Grabbing mid-flight works because the drag gesture owns these same motion
  // values and stops their animations. A drag commit pre-sets prevPos to the
  // committed spot, so its own store update produces a zero delta here.
  const prevPos = useRef({ x: placement.x, y: placement.y });
  useEffect(() => {
    const prev = prevPos.current;
    prevPos.current = { x: placement.x, y: placement.y };
    const dxPx = (prev.x - placement.x) * box.width;
    const dyPx = (prev.y - placement.y) * box.height;
    if (reducedMotion || (dxPx === 0 && dyPx === 0)) return;
    x.set(x.get() + dxPx);
    y.set(y.get() + dyPx);
    const cx = animate(x, 0, SETTLE_SPRING);
    const cy = animate(y, 0, SETTLE_SPRING);
    return () => {
      cx.stop();
      cy.stop();
    };
  }, [placement.x, placement.y, x, y, box.width, box.height, reducedMotion]);

  // Reposition: Framer's drag tracks the finger 1:1; on release we commit the
  // live offset (the presentation value — a grab mid-settle starts from a
  // non-zero x/y that a gesture-only offset would miss). dragMomentum off so
  // it lands where the finger left it.
  function handleDragEnd() {
    const delta = deltaToCenter(x.get(), y.get(), box);
    const committed = { x: clampPos(placement.x + delta.x), y: clampPos(placement.y + delta.y) };
    // The visual already sits at the commit target — no settle spring needed.
    prevPos.current = committed;
    onMove(committed.x, committed.y);
    // left/top now carry the offset — clear Framer's copy in the same tick.
    x.set(0);
    y.set(0);
  }

  // The item's centre in canvas pixels — the reference point for handle math.
  function centerPx(): Point {
    return centerToPixel({ x: placement.x, y: placement.y }, box);
  }

  // Shared pointer-drag loop for the resize + rotate handles. `compute` turns a
  // window pointer position (relative to the canvas) into a transform patch.
  // Moves only drive the motion values; the store commit (undo entry, autosave,
  // re-render) happens once, on release.
  function startHandleDrag(
    e: React.PointerEvent,
    compute: (pointerInCanvas: Point) => { scale?: number; rotation?: number },
  ) {
    e.preventDefault();
    e.stopPropagation();
    const canvasRect = ref.current?.closest("[data-canvas-box]")?.getBoundingClientRect();
    if (!canvasRect) return;
    let moved = false;
    const move = (ev: PointerEvent) => {
      moved = true;
      const pointer: Point = { x: ev.clientX - canvasRect.left, y: ev.clientY - canvasRect.top };
      const patch = compute(pointer);
      if (patch.scale !== undefined) scale.set(patch.scale);
      if (patch.rotation !== undefined) rotate.set(patch.rotation);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (moved) onTransform({ scale: scale.get(), rotation: rotate.get() });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <motion.div
      ref={ref}
      data-canvas-item
      drag={!reducedMotion}
      dragMomentum={false}
      onDragStart={onSelect}
      onDragEnd={reducedMotion ? undefined : handleDragEnd}
      className="absolute cursor-grab active:cursor-grabbing"
      transformTemplate={(_, generated) =>
        generated === "none" ? "translate(-50%, -50%)" : `translate(-50%, -50%) ${generated}`
      }
      style={{
        left: `${placement.x * 100}%`,
        top: `${placement.y * 100}%`,
        width: `${ITEM_BASE_WIDTH_RATIO * 100}%`,
        zIndex: placement.zIndex + (selected ? 1000 : 0),
        x,
        y,
        scale,
        rotate,
      }}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-label={label}
        className={`relative block aspect-square w-full rounded-sm focus:outline-none ${
          selected ? "ring-1 ring-accent-on-canvas" : ""
        }`}
      >
        {missing || !publicId ? (
          // Fixed neutrals — the canvas surface is white in both themes.
          <span className="flex h-full w-full items-center justify-center rounded-sm border border-dashed border-neutral-300 text-caption text-neutral-500">
            missing
          </span>
        ) : (
          <Image
            src={publicId}
            alt=""
            fill
            sizes="40vw"
            placeholder="blur"
            blurDataURL={dominantBlurDataUrl(facts?.dominantHex ?? null)}
            className={`pointer-events-none object-contain ${isCutout ? "drop-shadow-cutout" : ""}`}
            draggable={false}
          />
        )}
      </button>

      {selected && (
        <>
          {/* Resize handle — bottom-right corner. */}
          <button
            type="button"
            aria-label="Resize"
            onPointerDown={(e) =>
              startHandleDrag(e, (pointer) => ({
                scale: scaleFromHandle(centerPx(), pointer, itemBaseHalfDiagPx(box)),
              }))
            }
            className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full border border-border-hairline bg-surface-elevated shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          {/* Rotate handle — below centre. */}
          <button
            type="button"
            aria-label="Rotate"
            onPointerDown={(e) =>
              startHandleDrag(e, (pointer) => ({ rotation: rotationFromHandle(centerPx(), pointer) }))
            }
            className="absolute -bottom-8 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full border border-border-hairline bg-surface-elevated shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          {/* Remove + layer order — top edge. */}
          <div className="absolute -top-3 left-1/2 flex -translate-x-1/2 gap-1">
            <button
              type="button"
              aria-label="Send backward"
              onClick={onBackward}
              className="h-6 w-6 rounded-full border border-border-hairline bg-surface-elevated text-caption text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              ⤓
            </button>
            <button
              type="button"
              aria-label="Bring forward"
              onClick={onForward}
              className="h-6 w-6 rounded-full border border-border-hairline bg-surface-elevated text-caption text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              ⤒
            </button>
            <button
              type="button"
              aria-label="Remove"
              onClick={onRemove}
              className="h-6 w-6 rounded-full border border-border-hairline bg-surface-elevated text-caption text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              ×
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
}
