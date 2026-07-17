"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type UseMutationResult,
} from "@tanstack/react-query";
import {
  deleteItem,
  fetchBrands,
  fetchCategories,
  fetchItem,
  fetchItems,
  markItemWorn,
  reprocessItem,
  restoreItem,
  setItemFavorite,
  updateItem,
} from "@/lib/wardrobe-api";
import { fetchCompatibleItems } from "@/lib/recommendations-api";
import type { ApiResult } from "@/lib/api-client";
import type {
  Category,
  ClothingItem,
  ItemFilters,
  ListItemsResult,
  UpdateItemInput,
} from "@/lib/wardrobe-types";

export const REFETCH_INTERVAL_MS = 2000;

/**
 * Canonical cache identity for a filter state: inactive facets (undefined,
 * empty array) disappear, multi-value facets are sorted (they're sets, not
 * sequences), and the default "newest" sort is dropped — so every way of
 * expressing "no filtering" shares the one cache entry.
 */
export function normalizeFilters(filters: ItemFilters): ItemFilters {
  const normalized: ItemFilters = {};
  if (filters.categoryId) normalized.categoryId = filters.categoryId;
  if (filters.colorFamilies?.length) normalized.colorFamilies = [...filters.colorFamilies].sort();
  if (filters.brand) normalized.brand = filters.brand;
  if (filters.seasons?.length) normalized.seasons = [...filters.seasons].sort();
  if (filters.occasions?.length) normalized.occasions = [...filters.occasions].sort();
  if (filters.formality?.length) normalized.formality = [...filters.formality].sort((a, b) => a - b);
  if (filters.favorite !== undefined) normalized.favorite = filters.favorite;
  if (filters.q) normalized.q = filters.q;
  if (filters.sort && filters.sort !== "newest") normalized.sort = filters.sort;
  return normalized;
}

/** True when any result-narrowing facet is active (sort alone doesn't count). */
export function hasActiveFilters(filters: ItemFilters): boolean {
  const { sort, ...facets } = normalizeFilters(filters);
  void sort;
  return Object.keys(facets).length > 0;
}

export const wardrobeKeys = {
  categories: ["categories"] as const,
  brands: ["brands"] as const,
  /** Root of everything item-shaped — invalidating this hits lists AND details. */
  items: ["items"] as const,
  /** Root of all filtered list caches (setQueriesData targets). */
  lists: ["items", "list"] as const,
  list: (filters: ItemFilters) => ["items", "list", normalizeFilters(filters)] as const,
  item: (id: string) => ["items", "detail", id] as const,
  compatible: (id: string) => ["items", "detail", id, "compatible"] as const,
};

// Spec §1.5: poll the list every 2s while any item is still PROCESSING (its
// cutout hasn't swapped in yet), and stop the moment everything is settled so a
// quiet wardrobe makes no background requests. Pure so it's unit-testable.
export function itemsRefetchInterval(items: ClothingItem[] | undefined): number | false {
  if (!items || items.length === 0) return false;
  return items.some((item) => item.status === "PROCESSING") ? REFETCH_INTERVAL_MS : false;
}

/** All loaded pages as one flat list, in server order. */
export function flattenItems(data: InfiniteData<ListItemsResult> | undefined): ClothingItem[] {
  return data?.pages.flatMap((page) => page.items) ?? [];
}

// Small helper so a failed ApiResult becomes a thrown error TanStack can put
// into `isError`, while success unwraps to the bare data.
function unwrap<T>(result: ApiResult<T>): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

export function useCategories() {
  return useQuery({
    queryKey: wardrobeKeys.categories,
    queryFn: async () => unwrap(await fetchCategories()),
    staleTime: Infinity, // 13 fixed system categories; they don't change mid-session.
  });
}

export function useBrands() {
  return useQuery({
    queryKey: wardrobeKeys.brands,
    queryFn: async () => unwrap(await fetchBrands()),
  });
}

export function useItems(filters: ItemFilters = {}) {
  return useInfiniteQuery({
    queryKey: wardrobeKeys.list(filters),
    queryFn: async ({ pageParam }) =>
      unwrap(
        await fetchItems({
          ...normalizeFilters(filters),
          ...(pageParam !== undefined ? { cursor: pageParam } : {}),
        }),
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    refetchInterval: (query) => itemsRefetchInterval(flattenItems(query.state.data)),
  });
}

export function useItem(id: string | null) {
  return useQuery({
    queryKey: id ? wardrobeKeys.item(id) : wardrobeKeys.item("none"),
    queryFn: async () => unwrap(await fetchItem(id!)),
    enabled: id !== null,
  });
}

/** "Goes well with" rail (M5). Enabled only while a READY item's sheet is open — pass null otherwise. */
export function useCompatible(itemId: string | null) {
  return useQuery({
    queryKey: itemId ? wardrobeKeys.compatible(itemId) : wardrobeKeys.compatible("none"),
    queryFn: async () => unwrap(await fetchCompatibleItems(itemId!)),
    enabled: itemId !== null,
    staleTime: 60_000,
  });
}

export function useUpdateItem(
  id: string,
): UseMutationResult<ClothingItem, Error, UpdateItemInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateItemInput) => unwrap(await updateItem(id, input)),
    onSuccess: (updated) => {
      queryClient.setQueryData(wardrobeKeys.item(id), updated);
      void queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
    },
  });
}

export function useReprocessItem(id: string): UseMutationResult<ClothingItem, Error, void> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrap(await reprocessItem(id)),
    onSuccess: (updated) => {
      queryClient.setQueryData(wardrobeKeys.item(id), updated);
      void queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
    },
  });
}

// Soft delete + restore back the same item, powering the 10s undo toast. Delete
// resolves to void (204); restore returns the revived item.
export function useDeleteItem(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await deleteItem(id)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
    },
  });
}

// Reprocess keyed by id passed as a mutation variable — used by the grid's
// per-tile FAILED retry, where the id isn't known at hook-call time.
export function useReprocessItemById(): UseMutationResult<ClothingItem, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await reprocessItem(id)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
    },
  });
}

export function useRestoreItem(): UseMutationResult<ClothingItem, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await restoreItem(id)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
    },
  });
}

/** Pure list-cache updater for the optimistic favorite toggle. */
export function setFavoriteInList(
  data: InfiniteData<ListItemsResult> | undefined,
  id: string,
  favorite: boolean,
): InfiniteData<ListItemsResult> | undefined {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.map((item) => (item.id === id ? { ...item, isFavorite: favorite } : item)),
    })),
  };
}

export interface ToggleFavoriteVars {
  id: string;
  favorite: boolean;
}

interface ToggleFavoriteContext {
  listSnapshots: [readonly unknown[], InfiniteData<ListItemsResult> | undefined][];
  detailSnapshot: ClothingItem | undefined;
}

/**
 * Optimistic: the heart flips instantly in every cached list and the detail
 * sheet, rolls back on error, and reconciles with the server on settle. (A
 * favorites-only list may briefly keep a just-unfavorited item — the settle
 * invalidation removes it.)
 */
export function useToggleFavorite(): UseMutationResult<
  ClothingItem,
  Error,
  ToggleFavoriteVars,
  ToggleFavoriteContext
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, favorite }: ToggleFavoriteVars) =>
      unwrap(await setItemFavorite(id, favorite)),
    onMutate: async ({ id, favorite }) => {
      await queryClient.cancelQueries({ queryKey: wardrobeKeys.items });
      const listSnapshots = queryClient.getQueriesData<InfiniteData<ListItemsResult>>({
        queryKey: wardrobeKeys.lists,
      });
      queryClient.setQueriesData<InfiniteData<ListItemsResult>>({ queryKey: wardrobeKeys.lists }, (data) =>
        setFavoriteInList(data, id, favorite),
      );
      const detailSnapshot = queryClient.getQueryData<ClothingItem>(wardrobeKeys.item(id));
      if (detailSnapshot) {
        queryClient.setQueryData(wardrobeKeys.item(id), { ...detailSnapshot, isFavorite: favorite });
      }
      return { listSnapshots: [...listSnapshots], detailSnapshot };
    },
    onError: (_err, { id }, context) => {
      if (!context) return;
      for (const [key, data] of context.listSnapshots) {
        queryClient.setQueryData(key, data);
      }
      if (context.detailSnapshot) {
        queryClient.setQueryData(wardrobeKeys.item(id), context.detailSnapshot);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
    },
  });
}

/**
 * One tap = one wear. Not optimistic — the server owns the count — but the
 * detail cache is patched from the response so the sheet updates immediately.
 * The response has no `colors` relation, so it's merged over the cached detail
 * rather than replacing it.
 */
export function useMarkWorn(): UseMutationResult<ClothingItem, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await markItemWorn(id)),
    onSuccess: (updated) => {
      queryClient.setQueryData<ClothingItem>(wardrobeKeys.item(updated.id), (existing) =>
        existing ? { ...existing, ...updated } : undefined,
      );
      void queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
    },
  });
}

export type { Category, ClothingItem, InfiniteData, ItemFilters, ListItemsResult };
