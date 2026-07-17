import { apiRequest, apiRequestVoid, type ApiResult } from "./api-client";
import type {
  CompatibleItem,
  CompatibleItemsResult,
  OutfitSuggestion,
  SuggestionsResult,
} from "./recommendation-types";

// Browser-side recommendations client (M5). Relative paths through Next's
// `/api/*` rewrite; single-key envelopes unwrapped, same as outfits-api.ts.

export function fetchCompatibleItems(itemId: string, limit?: number): Promise<ApiResult<CompatibleItem[]>> {
  const query = limit !== undefined ? `?limit=${limit}` : "";
  return apiRequest<CompatibleItemsResult>(`/api/v1/items/${itemId}/compatible${query}`).then((r) =>
    r.ok ? { ok: true, data: r.data.items } : r,
  );
}

export function fetchOutfitSuggestions(): Promise<ApiResult<OutfitSuggestion[]>> {
  return apiRequest<SuggestionsResult>("/api/v1/recommendations/outfits").then((r) =>
    r.ok ? { ok: true, data: r.data.suggestions } : r,
  );
}

export function dismissSuggestion(hash: string): Promise<ApiResult<undefined>> {
  return apiRequestVoid(`/api/v1/recommendations/outfits/${hash}/dismiss`, { method: "POST" });
}
