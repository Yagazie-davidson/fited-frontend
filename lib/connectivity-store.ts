"use client";

// Module-level store for the one-shot manual "we're actually online" signal.
// components/ui/pull-to-refresh.tsx calls confirmOnline() once a probe
// request actually succeeds — navigator.onLine and the browser's online/
// offline events (lib/use-online.ts) are sometimes slow to notice a real
// reconnection. lib/use-connectivity.ts is the only reader, and is also
// responsible for calling clearConnectivityOverride() on the browser's own
// `offline` event, so a stale confirmation can never mask a real future
// disconnect. Mirrors the plain module-store shape lib/install-prompt.ts
// already uses for this kind of single shared value, rather than reaching
// for zustand (already a dependency, but used elsewhere for genuinely
// stateful stores with many actions — this is one flag).
let confirmed = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function confirmOnline(): void {
  if (confirmed) return;
  confirmed = true;
  emit();
}

export function clearConnectivityOverride(): void {
  if (!confirmed) return;
  confirmed = false;
  emit();
}

export function getConnectivityOverride(): boolean {
  return confirmed;
}

export function subscribeConnectivityOverride(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}
