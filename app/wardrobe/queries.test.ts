import { describe, expect, test } from "vitest";
import {
  REFETCH_INTERVAL_MS,
  flattenItems,
  hasActiveFilters,
  itemsRefetchInterval,
  normalizeFilters,
  setFavoriteInList,
  wardrobeKeys,
  type InfiniteData,
  type ListItemsResult,
} from "./queries";
import type { ClothingItem } from "@/lib/wardrobe-types";

function item(status: ClothingItem["status"], id = "i"): ClothingItem {
  return {
    id,
    userId: "u",
    categoryId: "c",
    name: null,
    brand: null,
    notes: null,
    seasons: [],
    occasions: [],
    formality: 3,
    pattern: "SOLID",
    isFavorite: false,
    wearCount: 0,
    lastWornAt: null,
    status,
    processingError: null,
    originalPublicId: "w/u/orig/x",
    cutoutPublicId: null,
    dominantHex: null,
    deletedAt: null,
    createdAt: "2026-07-13T00:00:00.000Z",
    updatedAt: "2026-07-13T00:00:00.000Z",
  };
}

describe("itemsRefetchInterval", () => {
  test("polls every 2s while any item is still PROCESSING", () => {
    expect(itemsRefetchInterval([item("READY"), item("PROCESSING")])).toBe(REFETCH_INTERVAL_MS);
  });

  test("stops polling once every item is settled (READY or FAILED)", () => {
    expect(itemsRefetchInterval([item("READY"), item("FAILED")])).toBe(false);
  });

  test("does not poll when there is no data yet", () => {
    expect(itemsRefetchInterval(undefined)).toBe(false);
  });

  test("does not poll an empty wardrobe", () => {
    expect(itemsRefetchInterval([])).toBe(false);
  });
});

describe("wardrobeKeys", () => {
  test("namespaces lists and details under the items root so one invalidation hits both", () => {
    expect(wardrobeKeys.items).toEqual(["items"]);
    expect(wardrobeKeys.lists).toEqual(["items", "list"]);
    expect(wardrobeKeys.list({})).toEqual(["items", "list", {}]);
    expect(wardrobeKeys.item("abc")).toEqual(["items", "detail", "abc"]);
    expect(wardrobeKeys.categories).toEqual(["categories"]);
    expect(wardrobeKeys.brands).toEqual(["brands"]);
  });
});

describe("normalizeFilters", () => {
  test("drops inactive facets so equivalent states share one cache entry", () => {
    expect(normalizeFilters({ colorFamilies: [], seasons: [], q: undefined, sort: "newest" })).toEqual({});
  });

  test("sorts multi-value facets (they are sets, not sequences)", () => {
    expect(normalizeFilters({ colorFamilies: ["NAVY", "BLUE"], formality: [5, 4] })).toEqual({
      colorFamilies: ["BLUE", "NAVY"],
      formality: [4, 5],
    });
  });

  test("keeps a non-default sort and active facets", () => {
    expect(normalizeFilters({ sort: "most_worn", favorite: true, q: "linen" })).toEqual({
      sort: "most_worn",
      favorite: true,
      q: "linen",
    });
  });
});

describe("hasActiveFilters", () => {
  test("sort alone is not a filter", () => {
    expect(hasActiveFilters({ sort: "most_worn" })).toBe(false);
    expect(hasActiveFilters({})).toBe(false);
  });

  test("any narrowing facet counts", () => {
    expect(hasActiveFilters({ favorite: true })).toBe(true);
    expect(hasActiveFilters({ q: "oxford" })).toBe(true);
    expect(hasActiveFilters({ seasons: ["WINTER"] })).toBe(true);
  });
});

function pages(...itemLists: ClothingItem[][]): InfiniteData<ListItemsResult> {
  return {
    pages: itemLists.map((items, i) => ({
      items,
      nextCursor: i === itemLists.length - 1 ? null : items[items.length - 1]!.id,
    })),
    pageParams: [undefined],
  };
}

describe("flattenItems", () => {
  test("flattens all pages in order and tolerates missing data", () => {
    const data = pages([item("READY", "a"), item("READY", "b")], [item("READY", "c")]);
    expect(flattenItems(data).map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(flattenItems(undefined)).toEqual([]);
  });
});

describe("setFavoriteInList", () => {
  test("flips only the matching item across pages, immutably", () => {
    const data = pages([item("READY", "a")], [item("READY", "b")]);
    const next = setFavoriteInList(data, "b", true)!;

    expect(next.pages[1]!.items[0]!.isFavorite).toBe(true);
    expect(next.pages[0]!.items[0]!.isFavorite).toBe(false);
    expect(data.pages[1]!.items[0]!.isFavorite).toBe(false); // original untouched
  });

  test("returns undefined data unchanged", () => {
    expect(setFavoriteInList(undefined, "a", true)).toBeUndefined();
  });
});
