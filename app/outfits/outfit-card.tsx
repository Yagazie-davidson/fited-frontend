"use client";

import { OutfitPreview } from "@/components/ui/outfit-preview";
import type { Outfit } from "@/lib/outfit-types";

export interface OutfitCardProps {
  outfit: Outfit;
  onOpen: () => void;
  onToggleFavorite: () => void;
}

export function OutfitCard({
  outfit,
  onOpen,
  onToggleFavorite,
}: OutfitCardProps) {
  return (
    // No card chrome (owner direction 2026-07-17): the outfit sits directly on
    // the gallery-white app surface; only the preview and the meta row.
    <div className="dw-fade-in relative">
      <button
        type="button"
        onClick={onOpen}
        aria-label={outfit.name ?? "Untitled outfit"}
        className="dw-focus block w-full"
      >
        <OutfitPreview items={outfit.items} />
        <span className="flex items-baseline justify-between gap-2 pt-1.5">
          <span className="truncate text-small font-medium text-text-primary">
            {outfit.name ?? "Untitled outfit"}
          </span>
          <span className="shrink-0 font-sans text-[11px] uppercase text-text-secondary">
            {outfit.wearCount > 0 ? `Worn ×${outfit.wearCount}` : "Unworn"}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-pressed={outfit.isFavorite}
        aria-label={
          outfit.isFavorite ? "Remove from favourites" : "Add to favourites"
        }
        className={`dw-focus absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-surface/80 backdrop-blur-sm after:absolute after:-inset-1.5 after:content-[''] ${
          outfit.isFavorite ? "text-accent" : "text-text-secondary"
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 20.3 4.7 13a4.8 4.8 0 0 1 0-6.8 4.8 4.8 0 0 1 6.8 0l.5.5.5-.5a4.8 4.8 0 0 1 6.8 6.8L12 20.3z"
            fill={outfit.isFavorite ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
