// Every client-side storage key in one place, so sign-out purge
// (lib/purge-local-data.ts) can't silently miss one.
export const QUERY_CACHE_IDB_KEY = "dw:query-cache:v1";
export const OUTFIT_DRAFT_KEY = "dw:outfit-draft:v1";
