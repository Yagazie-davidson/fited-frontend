"use client";

import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Toast } from "@/components/ui/toast";
import { createItem, createUploadSignature } from "@/lib/wardrobe-api";
import { prepareImageForUpload } from "@/lib/image-prep";
import { uploadToCloudinary } from "@/lib/cloudinary-upload";
import { uuidv7 } from "@/lib/uuidv7";
import type { ClothingItem, ItemFilters } from "@/lib/wardrobe-types";
import { AddItem, type AddItemDraft } from "./add-item";
import { BackfillBanner } from "./backfill-banner";
import { FilterBar } from "./filter-bar";
import { ItemGrid, type GridEntry } from "./item-grid";
import { ItemSheet } from "./item-sheet";
import {
  flattenItems,
  hasActiveFilters,
  useCategories,
  useDeleteItem,
  useItems,
  useReprocessItemById,
  useRestoreItem,
  useToggleFavorite,
  wardrobeKeys,
} from "./queries";

// A client-side optimistic card whose upload/create is still in flight (or
// failed). Reconciled away once the real item (same id) appears in the list.
interface PendingUpload {
  id: string;
  file: File;
  previewUrl: string;
  categoryId: string;
  name?: string;
  brand?: string;
  percent: number;
  failed: boolean;
}

// Synthesize a ClothingItem-shaped object for a pending card so it renders
// through the same GridTile as real items.
function pendingToItem(p: PendingUpload): ClothingItem {
  const now = new Date().toISOString();
  return {
    id: p.id,
    userId: "",
    categoryId: p.categoryId,
    name: p.name ?? null,
    brand: p.brand ?? null,
    notes: null,
    seasons: [],
    occasions: [],
    formality: 3,
    pattern: "SOLID",
    isFavorite: false,
    wearCount: 0,
    lastWornAt: null,
    status: p.failed ? "FAILED" : "PROCESSING",
    processingError: null,
    originalPublicId: "",
    cutoutPublicId: null,
    dominantHex: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function WardrobeView() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<ItemFilters>({});
  const {
    data: itemsData,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useItems(filters);
  const { data: categories } = useCategories();
  const deleteItemMutation = useDeleteItem();
  const restoreItemMutation = useRestoreItem();
  const reprocessMutation = useReprocessItemById();
  const toggleFavoriteMutation = useToggleFavorite();

  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deletedItem, setDeletedItem] = useState<ClothingItem | null>(null);

  // Any narrowing facet or non-default sort switches the grid from grouped
  // browse to a flat result list (grouping would hide the chosen sort order).
  const filtering =
    hasActiveFilters(filters) ||
    (filters.sort !== undefined && filters.sort !== "newest");

  const serverItems = flattenItems(itemsData);
  const serverIds = new Set(serverItems.map((i) => i.id));

  const runUpload = useCallback(
    async (upload: PendingUpload) => {
      const setFailed = () =>
        setPending((prev) =>
          prev.map((p) => (p.id === upload.id ? { ...p, failed: true } : p)),
        );
      const setPercent = (percent: number) =>
        setPending((prev) =>
          prev.map((p) => (p.id === upload.id ? { ...p, percent } : p)),
        );

      const prep = await prepareImageForUpload(upload.file);
      if (!prep.ok) return setFailed();

      const sig = await createUploadSignature();
      if (!sig.ok) return setFailed();

      const uploaded = await uploadToCloudinary({
        blob: prep.blob,
        signature: sig.data,
        onProgress: setPercent,
      });
      if (!uploaded.ok) return setFailed();

      const created = await createItem({
        id: upload.id,
        uploadPublicId: uploaded.publicId,
        categoryId: upload.categoryId,
        ...(upload.name ? { name: upload.name } : {}),
        ...(upload.brand ? { brand: upload.brand } : {}),
      });
      if (!created.ok) return setFailed();

      // Real item now exists (PROCESSING). Refresh the list (invalidate awaits
      // the refetch), then reconcile: drop the optimistic card and free its
      // local preview URL now that the real item renders in its place. Doing
      // this in the async handler (not an effect) avoids cascading renders.
      await queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
      setPending((prev) => prev.filter((p) => p.id !== upload.id));
      URL.revokeObjectURL(upload.previewUrl);
    },
    [queryClient],
  );

  const handleCommit = useCallback(
    (draft: AddItemDraft) => {
      const upload: PendingUpload = {
        id: uuidv7(),
        file: draft.file,
        previewUrl: draft.previewUrl,
        categoryId: draft.categoryId,
        percent: 0,
        failed: false,
        ...(draft.name ? { name: draft.name } : {}),
        ...(draft.brand ? { brand: draft.brand } : {}),
      };
      // Optimistic insert BEFORE any network work (spec §M2: instant card).
      setPending((prev) => [upload, ...prev]);
      void runUpload(upload);
    },
    [runUpload],
  );

  const handleRetry = useCallback(
    (item: ClothingItem) => {
      const stalled = pending.find((p) => p.id === item.id);
      if (stalled) {
        // Client-side upload failure: re-run the whole pipeline for this draft.
        setPending((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, failed: false, percent: 0 } : p,
          ),
        );
        void runUpload({ ...stalled, failed: false, percent: 0 });
      } else {
        // Server-side FAILED item: ask the API to reprocess it.
        reprocessMutation.mutate(item.id);
      }
    },
    [pending, runUpload, reprocessMutation],
  );

  const handleDeleted = useCallback(
    (item: ClothingItem) => {
      deleteItemMutation.mutate(item.id);
      setDeletedItem(item);
    },
    [deleteItemMutation],
  );

  const handleToggleFavorite = useCallback(
    (item: ClothingItem) => {
      toggleFavoriteMutation.mutate({
        id: item.id,
        favorite: !item.isFavorite,
      });
    },
    [toggleFavoriteMutation],
  );

  // Optimistic cards carry none of the filterable attributes yet, so they only
  // join the unfiltered browse view; a filtered result list stays honest.
  const pendingEntries: GridEntry[] = filtering
    ? []
    : pending
        .filter((p) => !serverIds.has(p.id))
        .map((p) => ({
          item: pendingToItem(p),
          previewUrl: p.previewUrl,
          uploadPercent: p.percent,
        }));
  const serverEntries: GridEntry[] = serverItems.map((item) => ({ item }));
  const entries = [...pendingEntries, ...serverEntries];

  const cats = categories ?? [];
  const wardrobeEmpty = !isLoading && entries.length === 0 && !filtering;
  const noMatches = !isLoading && entries.length === 0 && filtering;
  // Two renderings of the same trigger: labeled for the empty state's single
  // CTA, icon-only for the sticky header capsule once there's a grid to browse.
  const addControl =
    cats.length > 0 ? (
      <AddItem categories={cats} onCommit={handleCommit} />
    ) : null;
  const compactAddControl =
    cats.length > 0 ? (
      <AddItem categories={cats} onCommit={handleCommit} compact />
    ) : null;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10 pb-28 md:px-8">
      {/* <h1 className="mb-6 text-h1 font-semibold uppercase tracking-tight text-text-primary">Wardrobe</h1> */}

      {!wardrobeEmpty && !isError && (
        <FilterBar
          filters={filters}
          onChange={setFilters}
          categories={cats}
          addControl={compactAddControl}
        />
      )}

      {isLoading && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      )}

      {isError && !isLoading && (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <p className="text-small text-text-secondary">
            We couldn&rsquo;t load your wardrobe.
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

      {wardrobeEmpty && !isError && (
        <EmptyState
          icon={
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 3h12l-1.5 4h-9L6 3zM4.5 7h15l-1 14h-13l-1-14z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          }
          title="Your wardrobe is empty"
          description="Add your first piece — snap a photo and we'll cut it out for you."
          action={addControl}
        />
      )}

      {noMatches && !isError && (
        <EmptyState
          title="No matches"
          description="Nothing in your wardrobe fits these filters."
          action={
            <button
              type="button"
              onClick={() => setFilters({})}
              className="dw-focus rounded-sm border border-text-primary px-5 py-2.5 text-caption font-medium uppercase text-text-primary"
            >
              Clear filters
            </button>
          }
        />
      )}

      {!wardrobeEmpty && !noMatches && !isError && !isLoading && (
        <>
          {/* Cutout backfill offer (§4.3) — browse view only, like the
              optimistic upload cards, so a filtered list can't skew its count. */}
          {!filtering && <BackfillBanner items={serverItems} />}
          {filtering && (
            <p
              className="mb-3 text-caption text-text-secondary"
              aria-live="polite"
            >
              {entries.length}
              {hasNextPage ? "+" : ""} {entries.length === 1 ? "item" : "items"}
            </p>
          )}
          <ItemGrid
            entries={entries}
            categories={cats}
            grouped={!filtering}
            onOpen={(item) => setSelectedId(item.id)}
            onRetry={handleRetry}
            onToggleFavorite={handleToggleFavorite}
          />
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

      <ItemSheet
        itemId={selectedId}
        onClose={() => setSelectedId(null)}
        onDeleted={handleDeleted}
        onSelectItem={setSelectedId}
      />

      {deletedItem && (
        <Toast
          message="Item deleted"
          actionLabel="Undo"
          durationMs={10_000}
          onAction={() => restoreItemMutation.mutate(deletedItem.id)}
          onDismiss={() => setDeletedItem(null)}
        />
      )}
    </main>
  );
}
