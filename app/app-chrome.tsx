"use client";

import { usePathname } from "next/navigation";
import { InstallPromptListener } from "@/components/pwa/install-prompt-listener";
import { LaunchSplash } from "@/components/pwa/launch-splash";
import { PwaGate } from "@/components/pwa/pwa-gate";
import { SwUpdateToast } from "@/components/pwa/sw-update-toast";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { PullToRefresh } from "@/components/ui/pull-to-refresh";
import { TabBar, isSignedInRoute } from "@/components/ui/tab-bar";

// Global client chrome, mounted once in the root layout after {children}.
// The install listener is ungated (beforeinstallprompt fires wherever the
// user happens to be); banner + update toast + pull-to-refresh only make
// sense on signed-in surfaces. TabBar gates itself (and additionally hides
// on the builder). PwaGate and LaunchSplash are mutually exclusive by
// construction (browser-tab-only vs standalone-only) and both skip
// /session/* so a joining guest is never blocked.
export function AppChrome() {
  const pathname = usePathname();
  const onSessionRoute = pathname.startsWith("/session/");
  return (
    <>
      <InstallPromptListener />
      {!onSessionRoute && <PwaGate />}
      {!onSessionRoute && <LaunchSplash />}
      {isSignedInRoute(pathname) && (
        <>
          <OfflineBanner />
          <PullToRefresh />
          <SwUpdateToast />
        </>
      )}
      <TabBar />
    </>
  );
}
