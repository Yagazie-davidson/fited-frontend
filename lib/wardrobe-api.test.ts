import { afterEach, describe, expect, test, vi } from "vitest";
import {
  createUploadSignature,
  fetchBrands,
  fetchCategories,
  fetchItem,
  fetchItems,
  createItem,
  markItemWorn,
  setItemFavorite,
  updateItem,
  deleteItem,
  restoreItem,
  reprocessItem,
} from "./wardrobe-api";

function jsonResponse(body: unknown, status: number): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("wardrobe-api", () => {
  test("fetchCategories GETs through the /api rewrite and unwraps categories", async () => {
    const categories = [{ id: "c1", slug: "shirts", name: "Shirts" }];
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ categories }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchCategories();

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/categories", expect.objectContaining({ method: "GET" }));
    expect(result).toEqual({ ok: true, data: categories });
  });

  test("fetchItems passes cursor and limit as query params and unwraps the page", async () => {
    const page = { items: [{ id: "i1" }], nextCursor: "i1" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(page, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchItems({ cursor: "abc", limit: 50 });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/items?cursor=abc&limit=50",
      expect.objectContaining({ method: "GET" }),
    );
    expect(result).toEqual({ ok: true, data: page });
  });

  test("fetchItems with no args hits the bare items path", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [], nextCursor: null }, 200));
    vi.stubGlobal("fetch", fetchMock);

    await fetchItems();

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/items", expect.anything());
  });

  test("fetchItem unwraps the single item", async () => {
    const item = { id: "i1", colors: [] };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ item }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchItem("i1");

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/items/i1", expect.objectContaining({ method: "GET" }));
    expect(result).toEqual({ ok: true, data: item });
  });

  test("createItem POSTs the body and unwraps the created item", async () => {
    const item = { id: "i1", status: "PROCESSING" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ item }, 201));
    vi.stubGlobal("fetch", fetchMock);

    const body = { id: "0192-v7", uploadPublicId: "w/u1/orig/abc", categoryId: "cat1" };
    const result = await createItem(body);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/items",
      expect.objectContaining({ method: "POST", body: JSON.stringify(body) }),
    );
    expect(result).toEqual({ ok: true, data: item });
  });

  test("createItem treats the idempotent-replay 200 as success too", async () => {
    const item = { id: "i1" };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ item }, 200)));

    const result = await createItem({ uploadPublicId: "w/u1/orig/abc", categoryId: "cat1" });

    expect(result).toEqual({ ok: true, data: item });
  });

  test("updateItem PATCHes the id with the partial body", async () => {
    const item = { id: "i1", name: "Renamed" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ item }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await updateItem("i1", { name: "Renamed" });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/items/i1",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ name: "Renamed" }) }),
    );
    expect(result).toEqual({ ok: true, data: item });
  });

  test("deleteItem DELETEs and resolves to void on 204", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(null, 204));
    vi.stubGlobal("fetch", fetchMock);

    const result = await deleteItem("i1");

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/items/i1", expect.objectContaining({ method: "DELETE" }));
    expect(result).toEqual({ ok: true, data: undefined });
  });

  test("restoreItem POSTs to the restore sub-path", async () => {
    const item = { id: "i1", deletedAt: null };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ item }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await restoreItem("i1");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/items/i1/restore",
      expect.objectContaining({ method: "POST" }),
    );
    expect(result).toEqual({ ok: true, data: item });
  });

  test("reprocessItem POSTs to the reprocess sub-path", async () => {
    const item = { id: "i1", status: "PROCESSING" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ item }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await reprocessItem("i1");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/items/i1/reprocess",
      expect.objectContaining({ method: "POST" }),
    );
    expect(result).toEqual({ ok: true, data: item });
  });

  test("createUploadSignature POSTs to the signature endpoint", async () => {
    const sig = { signature: "s", timestamp: 1, folder: "w/u1/orig", allowedFormats: "jpg,png,webp,heic", apiKey: "k", cloudName: "c" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(sig, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await createUploadSignature();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/media/upload-signature",
      expect.objectContaining({ method: "POST" }),
    );
    expect(result).toEqual({ ok: true, data: sig });
  });

  test("surfaces the API error envelope on a failure status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ error: { code: "NOT_FOUND", message: "Item not found." } }, 404),
      ),
    );

    const result = await fetchItem("missing");

    expect(result).toEqual({ ok: false, code: "NOT_FOUND", message: "Item not found." });
  });

  test("returns a NETWORK_ERROR result rather than throwing when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const result = await fetchItems();

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("NETWORK_ERROR");
  });

  test("fetchItems serializes every M3 filter, CSV-joining multi-value facets", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [], nextCursor: null }, 200));
    vi.stubGlobal("fetch", fetchMock);

    await fetchItems({
      categoryId: "cat-1",
      colorFamilies: ["NAVY", "BLUE"],
      brand: "Uniqlo",
      seasons: ["WINTER"],
      occasions: ["WORK", "FORMAL"],
      formality: [4, 5],
      favorite: true,
      q: "oxford",
      sort: "most_worn",
      limit: 30,
    });

    const url = new URL(fetchMock.mock.calls[0]![0] as string, "http://localhost");
    expect(url.pathname).toBe("/api/v1/items");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      categoryId: "cat-1",
      color: "NAVY,BLUE",
      brand: "Uniqlo",
      season: "WINTER",
      occasion: "WORK,FORMAL",
      formality: "4,5",
      favorite: "true",
      q: "oxford",
      sort: "most_worn",
      limit: "30",
    });
  });

  test("fetchItems omits empty facet arrays and undefined filters entirely", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [], nextCursor: null }, 200));
    vi.stubGlobal("fetch", fetchMock);

    await fetchItems({ colorFamilies: [], seasons: [], q: undefined });

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/items", expect.anything());
  });

  test("fetchBrands unwraps the brands list", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ brands: ["Cos", "Uniqlo"] }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchBrands();

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/items/brands", expect.objectContaining({ method: "GET" }));
    expect(result).toEqual({ ok: true, data: ["Cos", "Uniqlo"] });
  });

  test("markItemWorn POSTs to the worn endpoint and unwraps the item", async () => {
    const item = { id: "i1", wearCount: 3 };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ item }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await markItemWorn("i1");

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/items/i1/worn", expect.objectContaining({ method: "POST" }));
    expect(result).toEqual({ ok: true, data: item });
  });

  test("setItemFavorite POSTs to favorite when true and DELETEs when false", async () => {
    const item = { id: "i1", isFavorite: true };
    // A Response body is single-use — build a fresh one per call.
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ item }, 200)));
    vi.stubGlobal("fetch", fetchMock);

    await setItemFavorite("i1", true);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/v1/items/i1/favorite",
      expect.objectContaining({ method: "POST" }),
    );

    await setItemFavorite("i1", false);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/v1/items/i1/favorite",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
