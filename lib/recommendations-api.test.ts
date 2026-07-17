import { afterEach, describe, expect, test, vi } from "vitest";
import { dismissSuggestion, fetchCompatibleItems, fetchOutfitSuggestions } from "./recommendations-api";

function mockJson(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }),
  );
}

afterEach(() => vi.restoreAllMocks());

describe("fetchCompatibleItems", () => {
  test("GETs the compatible rail without a query when limit is omitted, unwraps { items }", async () => {
    const items = [{ item: { id: "i2" }, score: 0.9, reasons: ["A classic pairing."] }];
    const fetchMock = mockJson({ items });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchCompatibleItems("i1");

    expect(result).toEqual({ ok: true, data: items });
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/v1/items/i1/compatible");
  });

  test("appends an explicit limit", async () => {
    const fetchMock = mockJson({ items: [] });
    vi.stubGlobal("fetch", fetchMock);
    await fetchCompatibleItems("i1", 6);
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/v1/items/i1/compatible?limit=6");
  });
});

describe("fetchOutfitSuggestions", () => {
  test("GETs the daily suggestions and unwraps { suggestions }", async () => {
    const suggestions = [{ hash: "a".repeat(64), score: 0.8, items: [], reasons: [] }];
    const fetchMock = mockJson({ suggestions });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchOutfitSuggestions();

    expect(result).toEqual({ ok: true, data: suggestions });
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/v1/recommendations/outfits");
  });
});

describe("dismissSuggestion", () => {
  test("POSTs the dismiss and resolves void on 204", async () => {
    const hash = "b".repeat(64);
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await dismissSuggestion(hash)).toEqual({ ok: true, data: undefined });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(`/api/v1/recommendations/outfits/${hash}/dismiss`);
    expect((init as RequestInit).method).toBe("POST");
  });
});
