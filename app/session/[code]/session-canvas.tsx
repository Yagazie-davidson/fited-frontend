"use client";

import Image from "next/image";
import type { SessionSnapshot } from "@/lib/session-types";
import { CANVAS_ASPECT } from "@/lib/outfit-geometry";
import { dominantBlurDataUrl } from "@/components/ui/grid-tile";

// Renders committed contributions (and an optional preview placement) on the
// same 3:4 normalized surface the outfit builder uses — placements are
// center-anchored 0..1 against that aspect, so the session canvas must match
// it or the saved outfit looks stretched when viewed later.
export function SessionCanvas({
  snapshot,
  preview,
}: {
  snapshot: SessionSnapshot;
  preview?: { itemId: string; x: number; y: number } | null;
}) {
  const byId = new Map(snapshot.pool.map((p) => [p.itemId, p]));
  const placed = [...snapshot.contributions].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      className="relative w-full border border-neutral-200 bg-neutral-50"
      style={{ aspectRatio: `${CANVAS_ASPECT.width} / ${CANVAS_ASPECT.height}` }}
    >
      {placed.map((c) => {
        const item = byId.get(c.itemId);
        const publicId = item?.cutoutPublicId ?? item?.originalPublicId;
        if (!publicId) return null;
        return (
          <div
            key={c.itemId}
            className="absolute"
            style={{
              left: `${c.x * 100}%`,
              top: `${c.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${c.scale}) rotate(${c.rotation}deg)`,
              width: "40%",
            }}
          >
            <Image
              src={publicId}
              alt={item?.name ?? ""}
              width={300}
              height={300}
              placeholder="blur"
              blurDataURL={dominantBlurDataUrl(item?.dominantHex ?? null)}
              className="h-auto w-full object-contain drop-shadow-cutout"
            />
          </div>
        );
      })}
      {preview &&
        (() => {
          const item = byId.get(preview.itemId);
          const publicId = item?.cutoutPublicId ?? item?.originalPublicId;
          if (!publicId) return null;
          return (
            <div
              className="absolute opacity-90 ring-2 ring-black"
              style={{ left: `${preview.x * 100}%`, top: `${preview.y * 100}%`, transform: "translate(-50%, -50%)", width: "40%" }}
            >
              <Image
                src={publicId}
                alt=""
                width={300}
                height={300}
                placeholder="blur"
                blurDataURL={dominantBlurDataUrl(item?.dominantHex ?? null)}
                className="h-auto w-full object-contain drop-shadow-cutout"
              />
            </div>
          );
        })()}
    </div>
  );
}
