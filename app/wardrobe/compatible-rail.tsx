"use client";

import Image from "next/image";
import { dominantBlurDataUrl } from "@/components/ui/grid-tile";
import { useCompatible } from "./queries";

// "Goes well with" rail (M5): small cutout tiles straight on the app surface —
// no card chrome, matching the wardrobe grid. Renders nothing at all unless it
// has results: an empty rail is noise, not information.
export function CompatibleRail({
  itemId,
  onSelectItem,
}: {
  itemId: string | null;
  onSelectItem: (id: string) => void;
}) {
  const { data: items } = useCompatible(itemId);

  if (!items || items.length === 0) return null;

  return (
    <section aria-label="Goes well with" className="mt-6">
      <h3 className="border-t border-border-hairline pt-3 font-sans text-caption uppercase tracking-wide text-text-secondary">
        Goes well with
      </h3>
      <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
        {items.map(({ item, reasons }) => {
          const isCutout = item.cutoutPublicId != null;
          // Same fallback as everywhere else: READY items may have no cutout
          // (flag-off pipeline) — show the original.
          const publicId =
            item.cutoutPublicId ??
            (item.status === "READY" ? item.originalPublicId : null);
          if (!publicId) return null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item.id)}
              className="w-24 shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="relative aspect-[3/4] w-full">
                <Image
                  src={publicId}
                  alt={item.name ?? ""}
                  fill
                  sizes="96px"
                  placeholder="blur"
                  blurDataURL={dominantBlurDataUrl(item.dominantHex)}
                  className={
                    isCutout
                      ? "object-contain drop-shadow-cutout"
                      : "object-cover"
                  }
                />
              </div>
              {reasons[0] !== undefined && (
                <p className="mt-1 truncate font-sans text-caption text-text-secondary">
                  {reasons[0]}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
