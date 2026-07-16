"use client";

import { useEffect, useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { useReducedMotion } from "framer-motion";
import { CANVAS_ASPECT, type Box } from "@/lib/outfit-geometry";
import type { OutfitItemFacts } from "@/lib/outfit-types";
import { useBuilderStore } from "./store";
import { CanvasItem } from "./canvas-item";

export interface CanvasProps {
  facts: Map<string, OutfitItemFacts>;
}

export function Canvas({ facts }: CanvasProps) {
  const { setNodeRef } = useDroppable({ id: "canvas" });
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box>({ width: 0, height: 0 });
  const reducedMotion = useReducedMotion() ?? false;

  const placements = useBuilderStore((s) => s.placements);
  const selectedItemId = useBuilderStore((s) => s.selectedItemId);
  const select = useBuilderStore((s) => s.select);
  const moveItem = useBuilderStore((s) => s.moveItem);
  const transformItem = useBuilderStore((s) => s.transformItem);
  const removeItem = useBuilderStore((s) => s.removeItem);
  const bringForward = useBuilderStore((s) => s.bringForward);
  const sendBackward = useBuilderStore((s) => s.sendBackward);

  // Measure the rendered canvas so pixel↔normalized math uses real dimensions.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setBox({ width: el.clientWidth, height: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={(node) => {
        boxRef.current = node;
        setNodeRef(node);
      }}
      data-canvas-box
      onClick={(e) => {
        // A click on the bare canvas (not an item) clears the selection.
        if (e.target === e.currentTarget) select(null);
      }}
      className="relative mx-auto w-full max-w-sm overflow-hidden rounded-lg bg-surface-canvas shadow-ambient"
      style={{ aspectRatio: `${CANVAS_ASPECT.width} / ${CANVAS_ASPECT.height}` }}
    >
      {placements.length === 0 && (
        // Fixed neutral, not a theme token — the canvas is white in both themes.
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-8 text-center text-small text-neutral-500">
          Drag items from your wardrobe to start building an outfit.
        </p>
      )}

      {box.width > 0 &&
        placements.map((placement) => (
          <CanvasItem
            key={placement.itemId}
            placement={placement}
            facts={facts.get(placement.itemId)}
            box={box}
            reducedMotion={reducedMotion}
            selected={selectedItemId === placement.itemId}
            onSelect={() => select(placement.itemId)}
            onMove={(x, y) => moveItem(placement.itemId, x, y)}
            onTransform={(patch) => transformItem(placement.itemId, patch)}
            onRemove={() => removeItem(placement.itemId)}
            onForward={() => bringForward(placement.itemId)}
            onBackward={() => sendBackward(placement.itemId)}
          />
        ))}
    </div>
  );
}
