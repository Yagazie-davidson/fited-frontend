"use client";

import { OutfitPreview } from "@/components/ui/outfit-preview";
import { tiltDegrees } from "@/lib/collage";
import type { Outfit } from "@/lib/outfit-types";

export interface OutfitCardProps {
  outfit: Outfit;
  onOpen: () => void;
  onToggleFavorite: () => void;
}

export function OutfitCard({ outfit, onOpen, onToggleFavorite }: OutfitCardProps) {
  return (
    <div
      className="dw-fade-in dw-tape relative rounded-md bg-surface-elevated p-2 pt-4 shadow-ambient"
      style={{ rotate: `${tiltDegrees(outfit.id)}deg` }}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={outfit.name ?? "Untitled outfit"}
        className="dw-focus block w-full rounded-sm"
      >
        <OutfitPreview items={outfit.items} />
        <span className="mt-2 block truncate text-left font-display text-h2 italic text-text-primary">
          {outfit.name ?? "Untitled outfit"}
        </span>
        <span className="mb-1 block text-left font-mono text-caption uppercase tracking-wider text-text-secondary">
          {outfit.wearCount > 0 ? `Worn ×${outfit.wearCount}` : "New fit"}
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-pressed={outfit.isFavorite}
        aria-label={outfit.isFavorite ? "Remove from favourites" : "Add to favourites"}
        className={`dw-focus absolute right-3 top-5 flex h-8 w-8 items-center justify-center rounded-full border border-border-ink bg-surface/80 backdrop-blur-sm after:absolute after:-inset-1.5 after:content-[''] ${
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
