"use client";

import { useEffect } from "react";
import { captureInstallPrompt, type BeforeInstallPromptEvent } from "@/lib/install-prompt";

// Renders nothing; exists so the beforeinstallprompt handler is registered as
// soon as the app shell hydrates, on every page (the event won't re-fire for
// a surface that mounts later).
export function InstallPromptListener() {
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault(); // suppress Chrome's mini-infobar; Settings re-triggers it
      captureInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);
  return null;
}
