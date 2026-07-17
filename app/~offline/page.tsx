export const metadata = { title: "Offline — Digital Wardrobe" };

// Precached by the service worker (app/sw.ts) and served for navigations to
// pages that were never cached. Static on purpose — no cookies/session read,
// so it prerenders and the SW can snapshot it at install time.
export default function OfflinePage() {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-caption uppercase tracking-wide text-text-secondary">Offline</p>
      <h1 className="text-h1 font-semibold uppercase tracking-tight text-text-primary">
        No connection
      </h1>
      <p className="text-small text-text-secondary">
        This page isn&rsquo;t saved offline. Reconnect and try again.
      </p>
    </main>
  );
}
