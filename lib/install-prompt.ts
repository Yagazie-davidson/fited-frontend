"use client";

import { useSyncExternalStore } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// Module-level store: beforeinstallprompt fires once, early (Chromium only);
// whichever surface renders later (the Settings install row) reads it from
// here. components/pwa/install-prompt-listener.tsx does the capturing.
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function captureInstallPrompt(event: BeforeInstallPromptEvent): void {
  deferredPrompt = event;
  emit();
}

export function clearInstallPrompt(): void {
  deferredPrompt = null;
  emit();
}

export function useInstallPrompt(): BeforeInstallPromptEvent | null {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => deferredPrompt,
    () => null,
  );
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

// iPadOS 13+ masquerades as macOS; detection there falls through to the
// generic no-row case, which is acceptable (spec §1: the install row hides
// when there is nothing we can offer).
export function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}
