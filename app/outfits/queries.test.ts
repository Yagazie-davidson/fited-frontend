import { describe, expect, test } from "vitest";
import {
  outfitKeys,
  normalizeOutfitFilters,
  flattenOutfits,
  setFavoriteInOutfitList,
  type InfiniteData,
} from "./queries";
import type { ListOutfitsResult, Outfit } from "@/lib/outfit-types";

function outfit(id: string, isFavorite = false): Outfit {
  return {
    id,
    userId: "u",
    name: null,
    isFavorite,
    wearCount: 0,
    lastWornAt: null,
    deletedAt: null,
    createdAt: "2026-07-13T00:00:00.000Z",
    updatedAt: "2026-07-13T00:00:00.000Z",
    items: [],
  };
}
function pages(...lists: Outfit[][]): InfiniteData<ListOutfitsResult> {
  return {
    pages: lists.map((outfits, i) => ({
      outfits,
      nextCursor: i === lists.length - 1 ? null : outfits[outfits.length - 1]!.id,
    })),
    pageParams: [undefined],
  };
}

describe("outfitKeys", () => {
  test("namespaces lists and details under one root", () => {
    expect(outfitKeys.all).toEqual(["outfits"]);
    expect(outfitKeys.lists).toEqual(["outfits", "list"]);
    expect(outfitKeys.list({})).toEqual(["outfits", "list", {}]);
    expect(outfitKeys.detail("o1")).toEqual(["outfits", "detail", "o1"]);
  });
});

describe("normalizeOutfitFilters", () => {
  test("drops the default sort and an inactive favorite facet", () => {
    expect(normalizeOutfitFilters({ sort: "newest", favorite: false })).toEqual({});
    expect(normalizeOutfitFilters({ sort: "most_worn", favorite: true })).toEqual({
      sort: "most_worn",
      favorite: true,
    });
  });
});

describe("flattenOutfits", () => {
  test("flattens pages in order and tolerates missing data", () => {
    expect(flattenOutfits(pages([outfit("a"), outfit("b")], [outfit("c")])).map((o) => o.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(flattenOutfits(undefined)).toEqual([]);
  });
});

describe("setFavoriteInOutfitList", () => {
  test("flips only the matching outfit, immutably", () => {
    const data = pages([outfit("a")], [outfit("b")]);
    const next = setFavoriteInOutfitList(data, "b", true)!;
    expect(next.pages[1]!.outfits[0]!.isFavorite).toBe(true);
    expect(data.pages[1]!.outfits[0]!.isFavorite).toBe(false); // original untouched
    expect(setFavoriteInOutfitList(undefined, "a", true)).toBeUndefined();
  });
});
