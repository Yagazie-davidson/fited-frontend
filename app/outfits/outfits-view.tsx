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
  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useOutfits({});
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

  // Icon-only twin of buildCta for the sticky capsule (matches the wardrobe
  // header's compact AddItem trigger); the labeled version stays for the
  // empty state's single CTA.
  const compactBuildCta = (
    <Link
      href="/outfits/builder"
      aria-label="New outfit"
      className="dw-focus flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-transform duration-150 active:scale-95"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M10 4v12M4 10h12"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    </Link>
  );

  // Secondary action (bordered, not accent-filled — New outfit stays primary):
  // entry point into M7 collaborative sessions, independent of whether the
  // user has any saved outfits yet.
  const compactSessionCta = (
    <Link
      href="/session/new"
      aria-label="Start a style session"
      className="dw-focus flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-hairline bg-surface-elevated text-text-primary transition-transform duration-150 active:scale-95"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="7" cy="10" r="4.25" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="13" cy="10" r="4.25" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </Link>
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10 pb-28 md:px-8">
      {/* Sticky floating glass capsule (.dw-glass), matching the wardrobe
          header and tab bar's floating-chrome language — the Saved/For you
          switch is this page's equivalent of the wardrobe's category chips,
          and New outfit its equivalent of Add item. No search/filters here:
          this page has no facets to match those against. */}
      <div className="dw-glass sticky top-[calc(env(safe-area-inset-top)+12px)] z-30 mb-6 flex items-center gap-2 rounded-[var(--radius-xl)] p-3 shadow-float">
        <div
          className="flex min-w-0 flex-1 gap-2"
          role="group"
          aria-label="View"
        >
          {(["saved", "foryou"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-current={tab === key ? "page" : undefined}
              className={`dw-focus flex-1 rounded-full border px-3 py-2 text-center font-sans text-caption font-medium uppercase tracking-wide transition-[color,background-color,border-color,transform] duration-150 active:scale-95 ${
                tab === key
                  ? "border-accent bg-accent text-white"
                  : "border-border-hairline bg-surface-elevated text-text-secondary"
              }`}
            >
              {key === "saved" ? "Saved" : "For you"}
            </button>
          ))}
        </div>
        {compactSessionCta}
        {!empty && compactBuildCta}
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
          <p className="text-small text-text-secondary">
            We couldn&rsquo;t load your outfits.
          </p>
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
                  toggleFavorite.mutate({
                    id: outfit.id,
                    favorite: !outfit.isFavorite,
                  })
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
