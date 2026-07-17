import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { del, get, set } from "idb-keyval";
import { QUERY_CACHE_IDB_KEY } from "./storage-keys";

export const PERSIST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // spec §2: ~7 days

// IndexedDB-backed persister: localStorage's ~5MB quota is too small for a
// stocked wardrobe's serialized query cache; idb-keyval keeps it off the main
// thread's storage limits. The QueryClient's gcTime must be >= PERSIST_MAX_AGE
// or garbage collection empties the cache before it's ever persisted (see
// app/providers.tsx).
export function createIdbPersister(key: string = QUERY_CACHE_IDB_KEY) {
  return createAsyncStoragePersister({
    key,
    storage: {
      getItem: async (k: string) => (await get<string>(k)) ?? null,
      setItem: (k: string, value: string) => set(k, value),
      removeItem: (k: string) => del(k),
    },
  });
}
