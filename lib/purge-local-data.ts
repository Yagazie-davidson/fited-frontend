import type { QueryClient } from "@tanstack/react-query";
import { del } from "idb-keyval";
import { OUTFIT_DRAFT_KEY, QUERY_CACHE_IDB_KEY } from "./storage-keys";

// Spec §2 privacy contract: signing out (or deleting the account) removes
// every locally cached trace — in-memory queries, the IndexedDB persist
// payload, the builder draft, and the SW's runtime caches (images + page
// shells). Best-effort: a failed cache drop must never block sign-out.
export async function purgeLocalData(queryClient: QueryClient): Promise<void> {
  queryClient.clear();
  try {
    await del(QUERY_CACHE_IDB_KEY);
  } catch {
    /* IndexedDB unavailable — nothing persisted there anyway */
  }
  try {
    localStorage.removeItem(OUTFIT_DRAFT_KEY);
  } catch {
    /* storage unavailable */
  }
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "CLEAR_RUNTIME_CACHES" });
  } catch {
    /* no SW in this browser */
  }
}
