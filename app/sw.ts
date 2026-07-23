import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheableResponsePlugin, CacheFirst, ExpirationPlugin, NetworkFirst, Serwist } from "serwist";
import { notificationContentFromPush } from "../lib/notification-content";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const OFFLINE_FALLBACK = "/~offline";
// Runtime cache names — the CLEAR_RUNTIME_CACHES handler (sign-out purge,
// spec §2) must list every name here. The precache is deliberately NOT
// purged: it holds only public build assets.
const IMAGE_CACHE = "dw-images-v1";
const PAGE_CACHE = "dw-pages-v1";

const serwist = new Serwist({
  precacheEntries: [
    ...(self.__SW_MANIFEST ?? []),
    { url: OFFLINE_FALLBACK, revision: process.env.NEXT_PUBLIC_APP_VERSION ?? "dev" },
  ],
  // No silent activation: the waiting SW is promoted by the update toast's
  // SKIP_WAITING message (Serwist handles that message type natively).
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      matcher: ({ url }) => url.hostname === "res.cloudinary.com",
      handler: new CacheFirst({
        cacheName: IMAGE_CACHE,
        plugins: [
          // Cross-origin <img> responses are opaque (status 0); the entry cap
          // bounds the quota those padded entries can consume.
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 }),
        ],
      }),
    },
    {
      // Last-known-good page shells for offline cold starts. Generic markup —
      // wardrobe data itself arrives client-side from the persisted query
      // cache (lib/query-persister.ts).
      matcher: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
      handler: new NetworkFirst({
        cacheName: PAGE_CACHE,
        networkTimeoutSeconds: 3,
        plugins: [new CacheableResponsePlugin({ statuses: [200] })],
      }),
    },
  ],
  fallbacks: {
    entries: [{ url: OFFLINE_FALLBACK, matcher: ({ request }) => request.destination === "document" }],
  },
});

self.addEventListener("message", (event) => {
  if ((event.data as { type?: string } | null)?.type === "CLEAR_RUNTIME_CACHES") {
    event.waitUntil(Promise.all([caches.delete(IMAGE_CACHE), caches.delete(PAGE_CACHE)]));
  }
});

// Web Push: display incoming notifications. event.data.json() can throw on a
// non-JSON payload, so it's read defensively; the helper supplies defaults for
// any missing/absent payload (content is TBD during the test phase).
self.addEventListener("push", (event) => {
  let raw: unknown = null;
  try {
    raw = event.data ? event.data.json() : null;
  } catch {
    raw = null;
  }
  const content = notificationContentFromPush(raw);
  event.waitUntil(self.registration.showNotification(content.title, content.options));
});

// Focus an existing app window if one is open, otherwise open the target URL.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data as { url?: string } | null)?.url ?? "/";
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clientList) {
        if ("focus" in client) {
          await client.focus();
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});

serwist.addEventListeners();
