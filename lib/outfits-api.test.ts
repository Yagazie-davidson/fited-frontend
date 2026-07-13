import { afterEach, describe, expect, test, vi } from "vitest";
import { createOutfit, fetchOutfits, updateOutfit, deleteOutfit } from "./outfits-api";

function mockJson(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }),
  );
}

afterEach(() => vi.restoreAllMocks());

describe("fetchOutfits", () => {
  test("omits an inactive favorite facet and default sort, unwraps the envelope", async () => {
    const fetchMock = mockJson({ outfits: [], nextCursor: null });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchOutfits({ sort: "newest" });

    expect(result).toEqual({ ok: true, data: { outfits: [], nextCursor: null } });
    const url = fetchMock.mock.calls[0]![0] as string;
    expect(url).toBe("/api/v1/outfits");
  });

  test("serializes favorite + non-default sort + cursor + limit", async () => {
    const fetchMock = mockJson({ outfits: [], nextCursor: null });
    vi.stubGlobal("fetch", fetchMock);

    await fetchOutfits({ favorite: true, sort: "most_worn", cursor: "cur", limit: 12 });

    const url = fetchMock.mock.calls[0]![0] as string;
    expect(url).toContain("favorite=true");
    expect(url).toContain("sort=most_worn");
    expect(url).toContain("cursor=cur");
    expect(url).toContain("limit=12");
  });
});

describe("createOutfit", () => {
  test("POSTs the body and unwraps { outfit }", async () => {
    const outfit = { id: "o1", items: [] };
    const fetchMock = mockJson({ outfit }, 201);
    vi.stubGlobal("fetch", fetchMock);

    const result = await createOutfit({ id: "o1", items: [{ itemId: "i1", x: 0.5, y: 0.5 }] });

    expect(result).toEqual({ ok: true, data: outfit });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/v1/outfits");
    expect((init as RequestInit).method).toBe("POST");
  });
});

describe("updateOutfit / deleteOutfit", () => {
  test("PATCH unwraps { outfit }; DELETE resolves void", async () => {
    const outfit = { id: "o1", name: "Friday", items: [] };
    vi.stubGlobal("fetch", mockJson({ outfit }));
    expect(await updateOutfit("o1", { name: "Friday" })).toEqual({ ok: true, data: outfit });

    const del = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", del);
    expect(await deleteOutfit("o1")).toEqual({ ok: true, data: undefined });
    expect((del.mock.calls[0]![1] as RequestInit).method).toBe("DELETE");
  });
});
