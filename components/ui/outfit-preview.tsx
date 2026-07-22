import Image from "next/image";
import { hasLoadedOnce, markLoaded } from "@/lib/image-load-cache";
import { CANVAS_ASPECT, ITEM_BASE_WIDTH_RATIO } from "@/lib/outfit-geometry";
import type { OutfitItem } from "@/lib/outfit-types";
import { dominantBlurDataUrl } from "./grid-tile";

// Read-only render of an outfit layout. The box holds a fixed 3:4 aspect; each
// placed item is absolutely positioned at its normalized centre (left/top as a
// percentage) and transformed to its own centre, then scaled/rotated. Items are
// assumed to arrive bottom-to-top (zIndex asc, the API's order) but we set
// zIndex explicitly so any order renders correctly.
//
// No card backing (owner direction 2026-07-17, same as the wardrobe tiles):
// the outfit renders straight onto whatever surface hosts it. overflow-hidden
// stays — placements allow modest off-canvas overflow, which must not bleed
// into neighbouring grid cells.

export interface OutfitPreviewProps {
  items: OutfitItem[];
  className?: string;
}

export function OutfitPreview({ items, className }: OutfitPreviewProps) {
  return (
    <div
      className={`relative overflow-hidden ${className ?? ""}`}
      style={{ aspectRatio: `${CANVAS_ASPECT.width} / ${CANVAS_ASPECT.height}` }}
    >
      {items.map((placed) => {
        const missing = placed.item.deletedAt !== null;
        const isCutout = placed.item.cutoutPublicId != null;
        // Same fallback as the builder canvas: READY items may have no cutout
        // (the flag-off pipeline never produces one) — show the original.
        const publicId =
          placed.item.cutoutPublicId ??
          (placed.item.status === "READY" ? placed.item.originalPublicId : null);
        return (
          <div
            key={placed.id}
            data-outfit-layer
            className="absolute"
            style={{
              left: `${placed.x * 100}%`,
              top: `${placed.y * 100}%`,
              width: `${ITEM_BASE_WIDTH_RATIO * 100}%`,
              zIndex: placed.zIndex,
              transform: `translate(-50%, -50%) scale(${placed.scale}) rotate(${placed.rotation}deg)`,
            }}
          >
            <div className="relative aspect-square w-full">
              {missing || !publicId ? (
                // Fixed neutrals — the preview surface is white in both themes.
                <div
                  data-outfit-missing
                  aria-hidden="true"
                  className="flex h-full w-full items-center justify-center rounded-sm border border-dashed border-neutral-300 text-caption text-neutral-500"
                >
                  ·
                </div>
              ) : (
                <Image
                  src={publicId}
                  alt={placed.item.name ?? ""}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  // Same reasoning as GridTile (components/ui/grid-tile.tsx):
                  // once loaded once this session, skip the blur replay so a
                  // cached revisit paints instantly instead of "reloading".
                  {...(hasLoadedOnce(publicId)
                    ? {}
                    : { placeholder: "blur" as const, blurDataURL: dominantBlurDataUrl(placed.item.dominantHex) })}
                  onLoad={() => markLoaded(publicId)}
                  className={`object-contain ${isCutout ? "drop-shadow-cutout" : ""}`}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
