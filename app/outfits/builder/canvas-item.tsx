"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, type PanInfo } from "framer-motion";
import {
  centerToPixel,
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
  const publicId = facts?.cutoutPublicId ?? null;
  const label = facts?.name ?? "Outfit item";

  // Reposition: Framer's drag tracks the finger 1:1; on release we convert the
  // pixel offset to a normalized delta and commit. dragMomentum off so it lands
  // where the finger left it (we own the spring via left/top updates).
  function handleDragEnd(_e: unknown, info: PanInfo) {
    const delta = deltaToCenter(info.offset.x, info.offset.y, box);
    onMove(placement.x + delta.x, placement.y + delta.y);
  }

  // The item's centre in canvas pixels — the reference point for handle math.
  function centerPx(): Point {
    return centerToPixel({ x: placement.x, y: placement.y }, box);
  }

  // Shared pointer-drag loop for the resize + rotate handles. `compute` turns a
  // window pointer position (relative to the canvas) into a transform patch. We
  // read the canvas rect off the handle's offset parent chain via the item ref.
  function startHandleDrag(
    e: React.PointerEvent,
    compute: (pointerInCanvas: Point) => { scale?: number; rotation?: number },
  ) {
    e.preventDefault();
    e.stopPropagation();
    const canvasRect = ref.current?.offsetParent?.getBoundingClientRect();
    if (!canvasRect) return;
    const move = (ev: PointerEvent) => {
      const pointer: Point = { x: ev.clientX - canvasRect.left, y: ev.clientY - canvasRect.top };
      onTransform(compute(pointer));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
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
      style={{
        left: `${placement.x * 100}%`,
        top: `${placement.y * 100}%`,
        width: `${ITEM_BASE_WIDTH_RATIO * 100}%`,
        zIndex: placement.zIndex + (selected ? 1000 : 0),
        transform: `translate(-50%, -50%) scale(${placement.scale}) rotate(${placement.rotation}deg)`,
      }}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-label={label}
        className={`relative block aspect-square w-full rounded-sm focus:outline-none ${
          selected ? "ring-2 ring-accent" : ""
        }`}
      >
        {missing || !publicId ? (
          <span className="flex h-full w-full items-center justify-center rounded-sm border border-dashed border-border-hairline text-caption text-text-secondary">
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
            className="pointer-events-none object-contain"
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
