"use client";

import { OutfitPreview } from "@/components/ui/outfit-preview";
import type { Outfit } from "@/lib/outfit-types";

export interface OutfitCardProps {
  outfit: Outfit;
  onOpen: () => void;
  onToggleFavorite: () => void;
}

export function OutfitCard({ outfit, onOpen, onToggleFavorite }: OutfitCardProps) {
  return (
    <div className="dw-fade-in relative">
      <button
        type="button"
        onClick={onOpen}
        aria-label={outfit.name ?? "Untitled outfit"}
        className="block w-full rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <OutfitPreview items={outfit.items} />
        <span className="mt-2 block truncate text-left text-small text-text-primary">
          {outfit.name ?? "Untitled outfit"}
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-pressed={outfit.isFavorite}
        aria-label={outfit.isFavorite ? "Remove from favourites" : "Add to favourites"}
        className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-surface/80 backdrop-blur-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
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
