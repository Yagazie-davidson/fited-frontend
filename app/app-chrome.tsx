"use client";

import { usePathname } from "next/navigation";
import { InstallPromptListener } from "@/components/pwa/install-prompt-listener";
import { SwUpdateToast } from "@/components/pwa/sw-update-toast";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { TabBar, isSignedInRoute } from "@/components/ui/tab-bar";

// Global client chrome, mounted once in the root layout after {children}.
// The install listener is ungated (beforeinstallprompt fires wherever the
// user happens to be); banner + update toast only make sense on signed-in
// surfaces. TabBar gates itself (and additionally hides on the builder).
export function AppChrome() {
  const pathname = usePathname();
  return (
    <>
      <InstallPromptListener />
      {isSignedInRoute(pathname) && (
        <>
          <OfflineBanner />
          <SwUpdateToast />
        </>
      )}
      <TabBar />
    </>
  );
}
