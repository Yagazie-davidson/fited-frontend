import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";

vi.mock("idb-keyval", () => ({ get: vi.fn(), set: vi.fn(), del: vi.fn() }));
import { del } from "idb-keyval";
import { purgeLocalData } from "./purge-local-data";
import { OUTFIT_DRAFT_KEY, QUERY_CACHE_IDB_KEY } from "./storage-keys";

const postMessageMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window.navigator, "serviceWorker", {
    configurable: true,
    value: { controller: { postMessage: postMessageMock } },
  });
  localStorage.setItem(OUTFIT_DRAFT_KEY, JSON.stringify({ outfitId: null, name: "", placements: [] }));
});

afterEach(() => {
  localStorage.clear();
});

describe("purgeLocalData", () => {
  test("clears query cache, IDB payload, draft key, and SW runtime caches", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["items", "all"], { items: [] });

    await purgeLocalData(queryClient);

    expect(queryClient.getQueryData(["items", "all"])).toBeUndefined();
    expect(del).toHaveBeenCalledWith(QUERY_CACHE_IDB_KEY);
    expect(localStorage.getItem(OUTFIT_DRAFT_KEY)).toBeNull();
    expect(postMessageMock).toHaveBeenCalledWith({ type: "CLEAR_RUNTIME_CACHES" });
  });

  test("survives a missing service worker", async () => {
    Object.defineProperty(window.navigator, "serviceWorker", {
      configurable: true,
      value: undefined,
    });
    await expect(purgeLocalData(new QueryClient())).resolves.toBeUndefined();
  });

  test("survives an IDB failure without blocking sign-out", async () => {
    vi.mocked(del).mockRejectedValueOnce(new Error("idb gone"));
    await expect(purgeLocalData(new QueryClient())).resolves.toBeUndefined();
  });
});
