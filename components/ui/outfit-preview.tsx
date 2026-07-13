import Image from "next/image";
import { CANVAS_ASPECT, ITEM_BASE_WIDTH_RATIO } from "@/lib/outfit-geometry";
import type { OutfitItem } from "@/lib/outfit-types";
import { dominantBlurDataUrl } from "./grid-tile";

// Read-only render of an outfit layout. The box holds a fixed 3:4 aspect; each
// placed item is absolutely positioned at its normalized centre (left/top as a
// percentage) and transformed to its own centre, then scaled/rotated. Items are
// assumed to arrive bottom-to-top (zIndex asc, the API's order) but we set
// zIndex explicitly so any order renders correctly.

export interface OutfitPreviewProps {
  items: OutfitItem[];
  className?: string;
}

export function OutfitPreview({ items, className }: OutfitPreviewProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-md bg-surface-elevated ${className ?? ""}`}
      style={{ aspectRatio: `${CANVAS_ASPECT.width} / ${CANVAS_ASPECT.height}` }}
    >
      {items.map((placed) => {
        const missing = placed.item.deletedAt !== null;
        const publicId = placed.item.cutoutPublicId;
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
                <div
                  data-outfit-missing
                  aria-hidden="true"
                  className="flex h-full w-full items-center justify-center rounded-sm border border-dashed border-border-hairline text-caption text-text-secondary"
                >
                  ·
                </div>
              ) : (
                <Image
                  src={publicId}
                  alt={placed.item.name ?? ""}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  placeholder="blur"
                  blurDataURL={dominantBlurDataUrl(placed.item.dominantHex)}
                  className="object-contain"
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
