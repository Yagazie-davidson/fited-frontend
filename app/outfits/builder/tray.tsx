"use client";

import Image from "next/image";
import { useDraggable } from "@dnd-kit/core";
import { dominantBlurDataUrl } from "@/components/ui/grid-tile";
import type { ClothingItem } from "@/lib/wardrobe-types";
import { useBuilderStore } from "./store";

// Shared by the tray thumb and the builder's DragOverlay preview. Needs a
// positioned parent (next/image fill).
export function TrayThumbImage({ item }: { item: ClothingItem }) {
  return (
    <Image
      src={item.cutoutPublicId ?? item.originalPublicId}
      alt=""
      fill
      sizes="80px"
      placeholder="blur"
      blurDataURL={dominantBlurDataUrl(item.dominantHex)}
      className="pointer-events-none object-contain"
      draggable={false}
    />
  );
}

function TrayThumb({ item, placed, onAdd }: { item: ClothingItem; placed: boolean; onAdd: (itemId: string) => void }) {
  // No self-transform while dragging: the thumb lives inside the tray's
  // overflow-scrolling strip, so moving it in place gets clipped at the tray
  // edge and stacks under canvas items. The builder renders a portaled
  // DragOverlay preview instead; the source thumb just dims.
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `tray-${item.id}`,
    data: { itemId: item.id },
    disabled: placed,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-label={placed ? `${item.name ?? "Item"} is already on the canvas` : `Add ${item.name ?? "item"} to canvas`}
      // Tap-to-add: the PointerSensor's 6px activation distance keeps a tap
      // from starting a drag, and dnd-kit suppresses the click that follows a
      // real drag — so this only fires for genuine taps (§5.3).
      onClick={placed ? undefined : () => onAdd(item.id)}
      className={`relative h-20 w-20 flex-shrink-0 touch-none overflow-hidden rounded-md border border-border-hairline bg-surface-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        placed ? "opacity-40" : "cursor-grab active:cursor-grabbing"
      } ${isDragging ? "opacity-30" : ""}`}
      {...(placed ? {} : listeners)}
      {...attributes}
    >
      <TrayThumbImage item={item} />
    </button>
  );
}

export interface TrayProps {
  items: ClothingItem[];
  onAdd: (itemId: string) => void;
}

export function Tray({ items, onAdd }: TrayProps) {
  // Select the stable `placements` array itself (not a derived `.map(...)`,
  // which would allocate a new array every call and break Zustand's snapshot
  // caching, causing an infinite render loop); derive the set in the body.
  const placements = useBuilderStore((s) => s.placements);
  const ready = items.filter((i) => i.status === "READY");
  const placedSet = new Set(placements.map((p) => p.itemId));

  if (ready.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-small text-text-secondary">
        No items yet — add clothes to your wardrobe first.
      </p>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto px-4 py-3">
      {ready.map((item) => (
        <TrayThumb key={item.id} item={item} placed={placedSet.has(item.id)} onAdd={onAdd} />
      ))}
    </div>
  );
}
