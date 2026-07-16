import { apiRequest, apiRequestVoid, type ApiResult } from "./api-client";
import type {
  Category,
  ClothingItem,
  CreateItemInput,
  ItemFilters,
  ListItemsResult,
  UpdateItemInput,
  UploadSignature,
} from "./wardrobe-types";

// Browser-side wardrobe client. Every path is relative and goes through Next's
// `/api/*` rewrite so response cookies land first-party (spec D2) — same wrapper
// (apiRequest) as lib/api-client.ts. Each function unwraps the API's single-key
// envelope ({ categories }, { item }, …) so callers get the bare payload.

export function createUploadSignature(): Promise<ApiResult<UploadSignature>> {
  return apiRequest<UploadSignature>("/api/v1/media/upload-signature", { method: "POST" });
}

export async function fetchCategories(): Promise<ApiResult<Category[]>> {
  const result = await apiRequest<{ categories: Category[] }>("/api/v1/categories");
  return result.ok ? { ok: true, data: result.data.categories } : result;
}

export function fetchItems(
  params?: ItemFilters & { cursor?: string; limit?: number },
): Promise<ApiResult<ListItemsResult>> {
  const query = new URLSearchParams();
  if (params?.cursor !== undefined) query.set("cursor", params.cursor);
  if (params?.limit !== undefined) query.set("limit", String(params.limit));
  if (params?.sort !== undefined) query.set("sort", params.sort);
  if (params?.categoryId !== undefined) query.set("categoryId", params.categoryId);
  // Multi-value facets go on the wire as one CSV param each (the API's
  // contract); an empty array means the facet is inactive and is omitted.
  if (params?.colorFamilies?.length) query.set("color", params.colorFamilies.join(","));
  if (params?.brand !== undefined) query.set("brand", params.brand);
  if (params?.seasons?.length) query.set("season", params.seasons.join(","));
  if (params?.occasions?.length) query.set("occasion", params.occasions.join(","));
  if (params?.formality?.length) query.set("formality", params.formality.join(","));
  if (params?.favorite !== undefined) query.set("favorite", String(params.favorite));
  if (params?.q !== undefined) query.set("q", params.q);
  const suffix = query.toString();
  return apiRequest<ListItemsResult>(`/api/v1/items${suffix ? `?${suffix}` : ""}`);
}

export async function fetchBrands(): Promise<ApiResult<string[]>> {
  const result = await apiRequest<{ brands: string[] }>("/api/v1/items/brands");
  return result.ok ? { ok: true, data: result.data.brands } : result;
}

export async function fetchItem(id: string): Promise<ApiResult<ClothingItem>> {
  const result = await apiRequest<{ item: ClothingItem }>(`/api/v1/items/${id}`);
  return result.ok ? { ok: true, data: result.data.item } : result;
}

export async function createItem(input: CreateItemInput): Promise<ApiResult<ClothingItem>> {
  const result = await apiRequest<{ item: ClothingItem }>("/api/v1/items", {
    method: "POST",
    body: input,
  });
  return result.ok ? { ok: true, data: result.data.item } : result;
}

export async function updateItem(
  id: string,
  input: UpdateItemInput,
): Promise<ApiResult<ClothingItem>> {
  const result = await apiRequest<{ item: ClothingItem }>(`/api/v1/items/${id}`, {
    method: "PATCH",
    body: input,
  });
  return result.ok ? { ok: true, data: result.data.item } : result;
}

export function deleteItem(id: string): Promise<ApiResult<undefined>> {
  return apiRequestVoid(`/api/v1/items/${id}`, { method: "DELETE" });
}

export async function restoreItem(id: string): Promise<ApiResult<ClothingItem>> {
  const result = await apiRequest<{ item: ClothingItem }>(`/api/v1/items/${id}/restore`, {
    method: "POST",
  });
  return result.ok ? { ok: true, data: result.data.item } : result;
}

export async function reprocessItem(id: string): Promise<ApiResult<ClothingItem>> {
  const result = await apiRequest<{ item: ClothingItem }>(`/api/v1/items/${id}/reprocess`, {
    method: "POST",
  });
  return result.ok ? { ok: true, data: result.data.item } : result;
}

export async function markItemWorn(id: string): Promise<ApiResult<ClothingItem>> {
  const result = await apiRequest<{ item: ClothingItem }>(`/api/v1/items/${id}/worn`, {
    method: "POST",
  });
  return result.ok ? { ok: true, data: result.data.item } : result;
}

export async function setItemFavorite(id: string, favorite: boolean): Promise<ApiResult<ClothingItem>> {
  const result = await apiRequest<{ item: ClothingItem }>(`/api/v1/items/${id}/favorite`, {
    method: favorite ? "POST" : "DELETE",
  });
  return result.ok ? { ok: true, data: result.data.item } : result;
}
