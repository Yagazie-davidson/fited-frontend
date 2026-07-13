"use client";

import Image from "next/image";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { dominantBlurDataUrl } from "@/components/ui/grid-tile";
import type { ClothingItem } from "@/lib/wardrobe-types";
import { useBuilderStore } from "./store";

function TrayThumb({ item, placed }: { item: ClothingItem; placed: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `tray-${item.id}`,
    data: { itemId: item.id },
    disabled: placed,
  });
  const publicId = item.cutoutPublicId ?? item.originalPublicId;

  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-label={placed ? `${item.name ?? "Item"} is already on the canvas` : `Add ${item.name ?? "item"} to canvas`}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={`relative h-20 w-20 flex-shrink-0 touch-none overflow-hidden rounded-md border border-border-hairline bg-surface-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        placed ? "opacity-40" : "cursor-grab active:cursor-grabbing"
      } ${isDragging ? "opacity-30" : ""}`}
      {...(placed ? {} : listeners)}
      {...attributes}
    >
      <Image
        src={publicId}
        alt=""
        fill
        sizes="80px"
        placeholder="blur"
        blurDataURL={dominantBlurDataUrl(item.dominantHex)}
        className="pointer-events-none object-contain"
        draggable={false}
      />
    </button>
  );
}

export interface TrayProps {
  items: ClothingItem[];
}

export function Tray({ items }: TrayProps) {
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
        <TrayThumb key={item.id} item={item} placed={placedSet.has(item.id)} />
      ))}
    </div>
  );
}
