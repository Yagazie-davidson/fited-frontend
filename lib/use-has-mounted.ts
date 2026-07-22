"use client";

import { useSyncExternalStore } from "react";

// SSR/first-client-render both report `false` (keeps hydration output
// identical); React then reconciles to the real `true` snapshot in a single
// post-hydration pass — the standard useSyncExternalStore "has mounted"
// idiom, already used the same way in lib/install-prompt.ts's
// useInstallPrompt. Shared by lib/pwa-gate.ts and lib/splash-gate.ts.
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
