import Image from "next/image";
import { itemNo, tileAspect } from "@/lib/collage";
import type { ClothingItem } from "@/lib/wardrobe-types";

// Builds a tiny solid-color blur placeholder from an item's dominantHex so the
// tile shows the garment's own colour while the cutout streams in, rather than
// a grey box (spec §7 "blur/dominant-color placeholder"). Falls back to a
// neutral tint when the pipeline hasn't extracted a colour yet.
export function dominantBlurDataUrl(hex: string | null): string {
  const fill = hex && /^#?[0-9a-fA-F]{6}$/.test(hex) ? (hex.startsWith("#") ? hex : `#${hex}`) : "#e5dfd2";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${fill}"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export interface GridTileProps {
  item: ClothingItem;
  /** Local object-URL for an optimistic card whose upload is still in flight. */
  previewUrl?: string;
  /** 0–100 upload progress for the optimistic card. */
  uploadPercent?: number;
  label: string;
  /** Category display name for the mono caption strip under the image. */
  caption?: string;
  onOpen: () => void;
  onRetry?: () => void;
  /** When set, the tile shows a heart toggle (hidden on optimistic cards — no server item to favourite yet). */
  onToggleFavorite?: () => void;
}

export function GridTile({
  item,
  previewUrl,
  uploadPercent,
  label,
  caption,
  onOpen,
  onRetry,
  onToggleFavorite,
}: GridTileProps) {
  const backgroundColor = item.dominantHex
    ? item.dominantHex.startsWith("#")
      ? item.dominantHex
      : `#${item.dominantHex}`
    : undefined;

  // What image (if any) to show. Optimistic cards use the local preview; ready
  // items use the Cloudinary cutout (falling back to the original); a still-
  // processing or failed item with no cutout just shows its colour placeholder.
  const isCutout = item.cutoutPublicId != null;
  const deliveryPublicId = item.cutoutPublicId ?? (item.status === "READY" ? item.originalPublicId : null);
  const isProcessing = item.status === "PROCESSING";
  const isFailed = item.status === "FAILED";

  return (
    <div className="dw-fade-in overflow-hidden rounded-md bg-surface-elevated shadow-ambient">
      <div className={`relative ${previewUrl ? "aspect-square" : tileAspect(item.id)} overflow-hidden`}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={label}
        className="dw-focus group absolute inset-0 h-full w-full cursor-pointer"
        // The dominant colour is a placeholder for opaque renders (processing,
        // uploading, original-photo fallback). A cutout is transparent — paint
        // nothing behind it so the garment sits on the app's own surface.
        style={backgroundColor && !isCutout ? { backgroundColor } : undefined}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob: URL, not a Cloudinary asset
          <img src={previewUrl} alt="" className="h-full w-full object-cover" />
        ) : deliveryPublicId ? (
          <Image
            src={deliveryPublicId}
            alt=""
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            placeholder="blur"
            blurDataURL={dominantBlurDataUrl(item.dominantHex)}
            // Cutouts are contained (never cropped) and carry the depth
            // shadow, same as the outfit surfaces; opaque originals stay
            // full-bleed cover, where the shadow would read wrong.
            className={`${
              isCutout ? "object-contain drop-shadow-cutout" : "object-cover"
            } transition-transform duration-300 group-hover:scale-[1.03]`}
          />
        ) : null}

        {(isProcessing || previewUrl) && (
          <span className="dw-shimmer absolute inset-0 opacity-70" aria-hidden="true" />
        )}
      </button>

      {(isProcessing || previewUrl) && (
        <span className="pointer-events-none absolute bottom-2 left-2 rounded-sm bg-surface/80 px-2 py-0.5 text-caption text-text-secondary backdrop-blur-sm">
          {uploadPercent !== undefined && uploadPercent < 100 ? `Uploading ${uploadPercent}%` : "Adding…"}
        </span>
      )}

      {onToggleFavorite && !previewUrl && (
        // Sibling (not nested) button, same reasoning as Retry below. Always
        // visible — touch screens have no hover to reveal it on.
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={item.isFavorite}
          aria-label={item.isFavorite ? "Remove from favourites" : "Add to favourites"}
          className={`dw-focus absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-border-ink bg-surface/80 backdrop-blur-sm transition-colors after:absolute after:-inset-1.5 after:content-[''] ${
            item.isFavorite ? "text-accent" : "text-text-secondary"
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 20.3 4.7 13a4.8 4.8 0 0 1 0-6.8 4.8 4.8 0 0 1 6.8 0l.5.5.5-.5a4.8 4.8 0 0 1 6.8 6.8L12 20.3z"
              fill={item.isFavorite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      {isFailed && (
        // Retry lives as a sibling (not nested) button so both remain valid,
        // separately-focusable controls. Tone is calm, not alarming ("without
        // shame"): the original photo still shows underneath.
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-surface/85 px-2 py-1.5 backdrop-blur-sm">
          <span className="text-caption text-text-secondary">Couldn&rsquo;t finish</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="dw-focus rounded-sm px-2 py-0.5 font-mono text-caption font-bold uppercase tracking-wide text-accent"
            >
              Retry
            </button>
          )}
        </div>
      )}
      </div>

      <div className="flex items-baseline justify-between gap-2 border-t border-border-hairline px-3 py-2">
        <span className="font-mono text-caption uppercase tracking-wider text-text-primary">
          No. {itemNo(item.id)}
        </span>
        {caption && (
          <span className="truncate font-mono text-caption uppercase tracking-wider text-text-secondary">
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
