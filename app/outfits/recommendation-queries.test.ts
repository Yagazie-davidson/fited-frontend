import { describe, expect, test } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { outfitKeys, removeSuggestionFromCache, utcDay } from "./queries";
import type { OutfitSuggestion } from "@/lib/recommendation-types";

function suggestion(hash: string): OutfitSuggestion {
  return { hash, score: 0.9, items: [], reasons: ["A classic pairing."] };
}

describe("utcDay", () => {
  test("is the UTC date in YYYY-MM-DD", () => {
    expect(utcDay()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(utcDay()).toBe(new Date().toISOString().slice(0, 10));
  });
});

describe("outfitKeys.suggestions", () => {
  test("namespaces under the outfits root, keyed by day", () => {
    expect(outfitKeys.suggestions("2026-07-17")).toEqual(["outfits", "suggestions", "2026-07-17"]);
  });
});

describe("removeSuggestionFromCache", () => {
  test("removes exactly the matching hash from today's cache", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(outfitKeys.suggestions(utcDay()), [suggestion("a".repeat(64)), suggestion("b".repeat(64))]);

    removeSuggestionFromCache(queryClient, "a".repeat(64));

    const remaining = queryClient.getQueryData<OutfitSuggestion[]>(outfitKeys.suggestions(utcDay()));
    expect(remaining?.map((s) => s.hash)).toEqual(["b".repeat(64)]);
  });

  test("is a no-op on an empty cache", () => {
    const queryClient = new QueryClient();
    expect(() => removeSuggestionFromCache(queryClient, "c".repeat(64))).not.toThrow();
    expect(queryClient.getQueryData(outfitKeys.suggestions(utcDay()))).toBeUndefined();
  });
});
