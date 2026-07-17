import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("idb-keyval", () => ({ get: vi.fn(), set: vi.fn(), del: vi.fn() }));
import { del, get, set } from "idb-keyval";
import { createIdbPersister } from "./query-persister";
import { QUERY_CACHE_IDB_KEY } from "./storage-keys";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createIdbPersister", () => {
  test("persistClient writes under the shared IDB key", async () => {
    const persister = createIdbPersister();
    await persister.persistClient({
      buster: "v1",
      timestamp: Date.now(),
      clientState: { mutations: [], queries: [] },
    });
    expect(set).toHaveBeenCalledTimes(1);
    expect(vi.mocked(set).mock.calls[0]![0]).toBe(QUERY_CACHE_IDB_KEY);
  });

  test("restoreClient reads the shared IDB key and round-trips", async () => {
    const payload = {
      buster: "v1",
      timestamp: 123,
      clientState: { mutations: [], queries: [] },
    };
    const persister = createIdbPersister();
    await persister.persistClient(payload);
    const stored = vi.mocked(set).mock.calls[0]![1] as string;
    vi.mocked(get).mockResolvedValueOnce(stored);
    await expect(persister.restoreClient()).resolves.toEqual(payload);
    expect(get).toHaveBeenCalledWith(QUERY_CACHE_IDB_KEY);
  });

  test("removeClient deletes the shared IDB key", async () => {
    await createIdbPersister().removeClient();
    expect(del).toHaveBeenCalledWith(QUERY_CACHE_IDB_KEY);
  });
});
