"use client";

import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OutfitPreview } from "@/components/ui/outfit-preview";
import { arrangeFlatLay, type LayoutPlacement } from "@/lib/outfit-layout";
import { buildSlotMap } from "@/lib/slot-map";
import { uuidv7 } from "@/lib/uuidv7";
import type { ClothingItem, LayerSlot } from "@/lib/wardrobe-types";
import type { OutfitSuggestion } from "@/lib/recommendation-types";
import type { OutfitItem } from "@/lib/outfit-types";
import { useCategories } from "@/app/wardrobe/queries";
import { removeSuggestionFromCache, useCreateOutfit, useDismissSuggestion, useSuggestions } from "./queries";

// A suggestion is an item SET — the flat-lay engine gives it a layout, both
// for the preview and for the placements Save persists: what you see is what
// gets saved (M5 spec §5).
export function suggestionPlacements(
  items: ClothingItem[],
  slots: ReadonlyMap<string, LayerSlot>,
): LayoutPlacement[] {
  const initial = items.map((item, index) => ({
    itemId: item.id,
    x: 0.5,
    y: 0.5,
    scale: 1,
    rotation: 0,
    zIndex: index,
  }));
  return arrangeFlatLay(initial, slots);
}

function toPreviewItems(suggestion: OutfitSuggestion, placements: LayoutPlacement[]): OutfitItem[] {
  const byId = new Map(suggestion.items.map((i) => [i.id, i]));
  return placements.map((p) => {
    const item = byId.get(p.itemId)!;
    return {
      id: item.id,
      outfitId: "",
      itemId: item.id,
      x: p.x,
      y: p.y,
      scale: p.scale,
      rotation: p.rotation,
      zIndex: p.zIndex,
      createdAt: "",
      item: {
        id: item.id,
        name: item.name,
        categoryId: item.categoryId,
        originalPublicId: item.originalPublicId,
        cutoutPublicId: item.cutoutPublicId,
        dominantHex: item.dominantHex,
        status: item.status,
        deletedAt: item.deletedAt,
      },
    };
  });
}

function SuggestionCard({ suggestion }: { suggestion: OutfitSuggestion }) {
  const { data: categories } = useCategories();
  const queryClient = useQueryClient();
  const createOutfit = useCreateOutfit();
  const dismiss = useDismissSuggestion();

  const placements = useMemo(() => {
    const slots = buildSlotMap(suggestion.items, categories);
    return suggestionPlacements(suggestion.items, slots);
  }, [suggestion.items, categories]);

  function handleSave() {
    createOutfit.mutate(
      { id: uuidv7(), items: placements },
      { onSuccess: () => removeSuggestionFromCache(queryClient, suggestion.hash) },
    );
  }

  return (
    <div data-suggestion={suggestion.hash}>
      <OutfitPreview items={toPreviewItems(suggestion, placements)} />
      <div className="mt-2 flex flex-col gap-0.5">
        {suggestion.reasons.map((reason) => (
          <p key={reason} className="font-mono text-caption text-text-secondary">
            {reason}
          </p>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={createOutfit.isPending}
          className="dw-focus rounded-sm bg-accent px-4 py-2 text-caption font-medium uppercase tracking-wide text-white disabled:opacity-50"
        >
          {createOutfit.isPending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => dismiss.mutate(suggestion.hash)}
          className="dw-focus rounded-sm border border-text-primary px-4 py-2 text-caption font-medium uppercase text-text-primary"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

export function ForYou() {
  const { data: suggestions, isLoading, isError, refetch } = useSuggestions();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[3/4]" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-small text-text-secondary">We couldn&rsquo;t load your suggestions.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="dw-focus rounded-sm border border-text-primary px-5 py-2.5 text-caption font-medium uppercase text-text-primary"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!suggestions || suggestions.length === 0) {
    return <EmptyState title="Not enough pieces yet." description="Add more items — suggestions refresh daily." />;
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {suggestions.map((suggestion) => (
        <SuggestionCard key={suggestion.hash} suggestion={suggestion} />
      ))}
    </div>
  );
}
