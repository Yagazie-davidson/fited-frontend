import { afterEach, describe, expect, it, vi } from "vitest";
import { createSession, contribute } from "./sessions-api";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

function ok(body: unknown) {
  return Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response);
}

describe("createSession", () => {
  it("POSTs and unwraps { code, id }", async () => {
    fetchMock.mockReturnValue(ok({ code: "ABC123XYZ", id: "s1" }));
    const res = await createSession({ title: "Friday", itemIds: ["i1"] });
    expect(res).toEqual({ ok: true, data: { code: "ABC123XYZ", id: "s1" } });
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/sessions", expect.objectContaining({ method: "POST" }));
  });
});

describe("contribute", () => {
  it("POSTs to the contributions path and returns the snapshot", async () => {
    fetchMock.mockReturnValue(ok({ status: "ACTIVE", turnCursor: 1 }));
    const res = await contribute("ABC123XYZ", { itemId: "i1", expectedCursor: 0, x: 0.5, y: 0.5 });
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/sessions/ABC123XYZ/contributions",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
