import { apiRequest, apiRequestVoid, type ApiResult } from "./api-client";
import type {
  CreateOutfitInput,
  ListOutfitsResult,
  Outfit,
  OutfitFilters,
  UpdateOutfitInput,
} from "./outfit-types";

// Browser-side outfits client. Every path is relative and goes through Next's
// `/api/*` rewrite (spec D2). Each function unwraps the API's single-key envelope
// ({ outfit } / { outfits, nextCursor }) so callers get the bare payload.

export function createOutfit(input: CreateOutfitInput): Promise<ApiResult<Outfit>> {
  return apiRequest<{ outfit: Outfit }>("/api/v1/outfits", { method: "POST", body: input }).then(
    (r) => (r.ok ? { ok: true, data: r.data.outfit } : r),
  );
}

export function fetchOutfits(
  params?: OutfitFilters & { cursor?: string; limit?: number },
): Promise<ApiResult<ListOutfitsResult>> {
  const query = new URLSearchParams();
  if (params?.cursor !== undefined) query.set("cursor", params.cursor);
  if (params?.limit !== undefined) query.set("limit", String(params.limit));
  // Default "newest" sort is elided so the base list shares one cache/URL.
  if (params?.sort !== undefined && params.sort !== "newest") query.set("sort", params.sort);
  if (params?.favorite) query.set("favorite", "true");
  const suffix = query.toString();
  return apiRequest<ListOutfitsResult>(`/api/v1/outfits${suffix ? `?${suffix}` : ""}`);
}

export function fetchOutfit(id: string): Promise<ApiResult<Outfit>> {
  return apiRequest<{ outfit: Outfit }>(`/api/v1/outfits/${id}`).then((r) =>
    r.ok ? { ok: true, data: r.data.outfit } : r,
  );
}

export function updateOutfit(id: string, input: UpdateOutfitInput): Promise<ApiResult<Outfit>> {
  return apiRequest<{ outfit: Outfit }>(`/api/v1/outfits/${id}`, { method: "PATCH", body: input }).then(
    (r) => (r.ok ? { ok: true, data: r.data.outfit } : r),
  );
}

export function deleteOutfit(id: string): Promise<ApiResult<undefined>> {
  return apiRequestVoid(`/api/v1/outfits/${id}`, { method: "DELETE" });
}

export function restoreOutfit(id: string): Promise<ApiResult<Outfit>> {
  return apiRequest<{ outfit: Outfit }>(`/api/v1/outfits/${id}/restore`, { method: "POST" }).then(
    (r) => (r.ok ? { ok: true, data: r.data.outfit } : r),
  );
}

export function duplicateOutfit(id: string): Promise<ApiResult<Outfit>> {
  return apiRequest<{ outfit: Outfit }>(`/api/v1/outfits/${id}/duplicate`, { method: "POST" }).then(
    (r) => (r.ok ? { ok: true, data: r.data.outfit } : r),
  );
}

export function markOutfitWorn(id: string): Promise<ApiResult<Outfit>> {
  return apiRequest<{ outfit: Outfit }>(`/api/v1/outfits/${id}/worn`, { method: "POST" }).then(
    (r) => (r.ok ? { ok: true, data: r.data.outfit } : r),
  );
}
