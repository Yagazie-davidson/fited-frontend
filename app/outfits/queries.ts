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
  createOutfit,
  deleteOutfit,
  duplicateOutfit,
  fetchOutfit,
  fetchOutfits,
  markOutfitWorn,
  restoreOutfit,
  updateOutfit,
} from "@/lib/outfits-api";
import { dismissSuggestion, fetchOutfitSuggestions } from "@/lib/recommendations-api";
import type { ApiResult } from "@/lib/api-client";
import type {
  CreateOutfitInput,
  ListOutfitsResult,
  Outfit,
  OutfitFilters,
  UpdateOutfitInput,
} from "@/lib/outfit-types";
import type { OutfitSuggestion } from "@/lib/recommendation-types";
import type { QueryClient } from "@tanstack/react-query";

/** Canonical cache identity for an outfit-list filter state. */
export function normalizeOutfitFilters(filters: OutfitFilters): OutfitFilters {
  const normalized: OutfitFilters = {};
  if (filters.favorite) normalized.favorite = true;
  if (filters.sort && filters.sort !== "newest") normalized.sort = filters.sort;
  return normalized;
}

export const outfitKeys = {
  all: ["outfits"] as const,
  lists: ["outfits", "list"] as const,
  list: (filters: OutfitFilters) => ["outfits", "list", normalizeOutfitFilters(filters)] as const,
  detail: (id: string) => ["outfits", "detail", id] as const,
  suggestions: (day: string) => ["outfits", "suggestions", day] as const,
};

/** Suggestions are daily: keying by UTC day makes a new day naturally refetch (M5 spec §5). */
export function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

export function flattenOutfits(data: InfiniteData<ListOutfitsResult> | undefined): Outfit[] {
  return data?.pages.flatMap((page) => page.outfits) ?? [];
}

export function setFavoriteInOutfitList(
  data: InfiniteData<ListOutfitsResult> | undefined,
  id: string,
  favorite: boolean,
): InfiniteData<ListOutfitsResult> | undefined {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      outfits: page.outfits.map((o) => (o.id === id ? { ...o, isFavorite: favorite } : o)),
    })),
  };
}

function unwrap<T>(result: ApiResult<T>): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

export function useOutfits(filters: OutfitFilters = {}) {
  return useInfiniteQuery({
    queryKey: outfitKeys.list(filters),
    queryFn: async ({ pageParam }) =>
      unwrap(
        await fetchOutfits({
          ...normalizeOutfitFilters(filters),
          ...(pageParam !== undefined ? { cursor: pageParam } : {}),
        }),
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useOutfit(id: string | null) {
  return useQuery({
    queryKey: id ? outfitKeys.detail(id) : outfitKeys.detail("none"),
    queryFn: async () => unwrap(await fetchOutfit(id!)),
    enabled: id !== null,
  });
}

export function useCreateOutfit(): UseMutationResult<Outfit, Error, CreateOutfitInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateOutfitInput) => unwrap(await createOutfit(input)),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: outfitKeys.all }),
  });
}

export interface UpdateOutfitVars {
  id: string;
  input: UpdateOutfitInput;
}
export function useUpdateOutfit(): UseMutationResult<Outfit, Error, UpdateOutfitVars> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: UpdateOutfitVars) => unwrap(await updateOutfit(id, input)),
    onSuccess: (updated) => {
      queryClient.setQueryData(outfitKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: outfitKeys.lists });
    },
  });
}

export function useDeleteOutfit(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await deleteOutfit(id)),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: outfitKeys.all }),
  });
}

export function useRestoreOutfit(): UseMutationResult<Outfit, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await restoreOutfit(id)),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: outfitKeys.all }),
  });
}

export function useDuplicateOutfit(): UseMutationResult<Outfit, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await duplicateOutfit(id)),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: outfitKeys.all }),
  });
}

export interface ToggleOutfitFavoriteVars {
  id: string;
  favorite: boolean;
}
interface ToggleContext {
  listSnapshots: [readonly unknown[], InfiniteData<ListOutfitsResult> | undefined][];
  detailSnapshot: Outfit | undefined;
}
export function useToggleOutfitFavorite(): UseMutationResult<
  Outfit,
  Error,
  ToggleOutfitFavoriteVars,
  ToggleContext
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, favorite }: ToggleOutfitFavoriteVars) =>
      unwrap(await updateOutfit(id, { isFavorite: favorite })),
    onMutate: async ({ id, favorite }) => {
      await queryClient.cancelQueries({ queryKey: outfitKeys.all });
      const listSnapshots = queryClient.getQueriesData<InfiniteData<ListOutfitsResult>>({
        queryKey: outfitKeys.lists,
      });
      queryClient.setQueriesData<InfiniteData<ListOutfitsResult>>({ queryKey: outfitKeys.lists }, (data) =>
        setFavoriteInOutfitList(data, id, favorite),
      );
      const detailSnapshot = queryClient.getQueryData<Outfit>(outfitKeys.detail(id));
      if (detailSnapshot) {
        queryClient.setQueryData(outfitKeys.detail(id), { ...detailSnapshot, isFavorite: favorite });
      }
      return { listSnapshots: [...listSnapshots], detailSnapshot };
    },
    onError: (_err, { id }, context) => {
      if (!context) return;
      for (const [key, data] of context.listSnapshots) queryClient.setQueryData(key, data);
      if (context.detailSnapshot) queryClient.setQueryData(outfitKeys.detail(id), context.detailSnapshot);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: outfitKeys.all }),
  });
}

/**
 * Daily "For you" suggestions. staleTime Infinity within the day (the server's
 * daily seed makes refetches return the same answer anyway); outfit mutations
 * invalidate `outfitKeys.all`, which refetches this too — the server then
 * excludes freshly-saved item-sets by hash.
 */
export function useSuggestions() {
  return useQuery({
    queryKey: outfitKeys.suggestions(utcDay()),
    queryFn: async () => unwrap(await fetchOutfitSuggestions()),
    staleTime: Infinity,
  });
}

export function removeSuggestionFromCache(queryClient: QueryClient, hash: string): void {
  queryClient.setQueryData<OutfitSuggestion[]>(outfitKeys.suggestions(utcDay()), (current) =>
    current?.filter((s) => s.hash !== hash),
  );
}

interface DismissContext {
  snapshot: OutfitSuggestion[] | undefined;
}

/** Optimistic dismiss: drop the card immediately, restore the snapshot on error. */
export function useDismissSuggestion(): UseMutationResult<void, Error, string, DismissContext> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (hash: string) => unwrap(await dismissSuggestion(hash)),
    onMutate: async (hash) => {
      await queryClient.cancelQueries({ queryKey: outfitKeys.suggestions(utcDay()) });
      const snapshot = queryClient.getQueryData<OutfitSuggestion[]>(outfitKeys.suggestions(utcDay()));
      removeSuggestionFromCache(queryClient, hash);
      return { snapshot };
    },
    onError: (_err, _hash, context) => {
      if (context?.snapshot) {
        queryClient.setQueryData(outfitKeys.suggestions(utcDay()), context.snapshot);
      }
    },
  });
}

export function useMarkOutfitWorn(): UseMutationResult<Outfit, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await markOutfitWorn(id)),
    onSuccess: (updated) => {
      queryClient.setQueryData(outfitKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: outfitKeys.lists });
    },
  });
}

export type { InfiniteData, ListOutfitsResult, Outfit };
