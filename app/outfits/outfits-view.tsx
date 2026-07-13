"use client";

import { useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OutfitCard } from "./outfit-card";
import { OutfitDetail } from "./outfit-detail";
import { useOutfits, flattenOutfits, useToggleOutfitFavorite } from "./queries";

export function OutfitsView() {
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useOutfits({});
  const toggleFavorite = useToggleOutfitFavorite();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const outfits = flattenOutfits(data);
  const empty = !isLoading && !isError && outfits.length === 0;

  const buildCta = (
    <Link
      href="/outfits/builder"
      className="inline-flex items-center rounded-full bg-accent px-5 py-2.5 text-small font-medium text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      New outfit
    </Link>
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 md:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-display font-semibold text-text-primary">Outfits</h1>
        {!empty && buildCta}
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4]" />
          ))}
        </div>
      )}

      {isError && !isLoading && (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <p className="text-small text-text-secondary">We couldn&rsquo;t load your outfits.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-full border border-border-hairline px-5 py-2.5 text-small font-medium text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Try again
          </button>
        </div>
      )}

      {empty && (
        <EmptyState
          title="No outfits yet"
          description="Build your first look on the canvas — drag pieces together and save it."
          action={buildCta}
        />
      )}

      {!isLoading && !isError && outfits.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {outfits.map((outfit) => (
              <OutfitCard
                key={outfit.id}
                outfit={outfit}
                onOpen={() => setSelectedId(outfit.id)}
                onToggleFavorite={() =>
                  toggleFavorite.mutate({ id: outfit.id, favorite: !outfit.isFavorite })
                }
              />
            ))}
          </div>
          {hasNextPage && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
                className="rounded-full border border-border-hairline px-5 py-2.5 text-small font-medium text-text-primary disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {isFetchingNextPage ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}

      <OutfitDetail outfitId={selectedId} onClose={() => setSelectedId(null)} />
    </main>
  );
}
