"use client";

import { useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OutfitCard } from "./outfit-card";
import { OutfitDetail } from "./outfit-detail";
import { ForYou } from "./for-you";
import { useOutfits, flattenOutfits, useToggleOutfitFavorite } from "./queries";

export function OutfitsView() {
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useOutfits({});
  const toggleFavorite = useToggleOutfitFavorite();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"saved" | "foryou">("saved");

  const outfits = flattenOutfits(data);
  const empty = !isLoading && !isError && outfits.length === 0;

  const buildCta = (
    <Link
      href="/outfits/builder"
      className="dw-focus inline-flex items-center rounded-sm bg-accent px-5 py-2.5 text-caption font-medium uppercase tracking-wide text-white"
    >
      New outfit
    </Link>
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10 pb-28 md:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-h1 font-semibold uppercase tracking-tight text-text-primary">Outfits</h1>
        {!empty && buildCta}
      </div>

      <div className="mb-6 flex gap-6 border-b border-border-hairline">
        {(["saved", "foryou"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            aria-current={tab === key ? "page" : undefined}
            className={`dw-focus -mb-px border-b pb-2 font-mono text-caption uppercase tracking-wide ${
              tab === key
                ? "border-text-primary text-text-primary"
                : "border-transparent text-text-secondary"
            }`}
          >
            {key === "saved" ? "Saved" : "For you"}
          </button>
        ))}
      </div>

      {tab === "foryou" && <ForYou />}

      {tab === "saved" && isLoading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4]" />
          ))}
        </div>
      )}

      {tab === "saved" && isError && !isLoading && (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <p className="text-small text-text-secondary">We couldn&rsquo;t load your outfits.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="dw-focus rounded-sm border border-text-primary px-5 py-2.5 text-caption font-medium uppercase text-text-primary"
          >
            Try again
          </button>
        </div>
      )}

      {tab === "saved" && empty && (
        <EmptyState
          title="No outfits yet"
          description="Build your first look on the canvas — drag pieces together and save it."
          action={buildCta}
        />
      )}

      {tab === "saved" && !isLoading && !isError && outfits.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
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
                className="dw-focus rounded-sm border border-text-primary px-5 py-2.5 text-caption font-medium uppercase text-text-primary disabled:opacity-50"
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
