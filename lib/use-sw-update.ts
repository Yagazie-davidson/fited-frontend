"use client";

import { useCallback, useEffect, useState } from "react";

// Surfaces the "a newer build is waiting" state (the SW registers with
// skipWaiting: false — see app/sw.ts). applyUpdate promotes the waiting
// worker via Serwist's native SKIP_WAITING message handling; the
// controllerchange listener then reloads so the new precache serves the whole
// page consistently.
export function useServiceWorkerUpdate(): { updateReady: boolean; applyUpdate: () => void } {
  const [waiting, setWaiting] = useState<Pick<ServiceWorker, "postMessage"> | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const container = navigator.serviceWorker;
    let cancelled = false;

    void container.getRegistration().then((registration) => {
      if (!registration || cancelled) return;
      if (registration.waiting) setWaiting(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        installing?.addEventListener("statechange", () => {
          // "installed" with an existing controller = a new build is parked
          // behind the running one (first-ever install has no controller).
          if (installing.state === "installed" && container.controller) {
            setWaiting(registration.waiting ?? installing);
          }
        });
      });
    });

    const onControllerChange = () => window.location.reload();
    container.addEventListener("controllerchange", onControllerChange);
    return () => {
      cancelled = true;
      container.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    waiting?.postMessage({ type: "SKIP_WAITING" });
  }, [waiting]);

  return { updateReady: waiting !== null, applyUpdate };
}
