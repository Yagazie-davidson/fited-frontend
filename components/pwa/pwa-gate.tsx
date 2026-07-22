"use client";

import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import {
  clearInstallPrompt,
  isIos,
  useInstallPrompt,
} from "@/lib/install-prompt";
import { isDesktop, useGateState } from "@/lib/pwa-gate";

// Code-split so qrcode-generator stays out of the audited public bundles
// (/, /signin) — the QR branch is desktop-only and desktop pages aren't in the
// 200 KB LHCI budget (docs/DECISIONS.md #96). ssr:false: it reads no server data.
const QrCode = dynamic(() => import("./qr-code").then((m) => m.QrCode), {
  ssr: false,
});

// First-load push into the installed PWA (owner: dismissible hard block).
// Full-screen overlay; self-gates via useGateState (standalone / dismissed).
export function PwaGate() {
  const { open, dismiss } = useGateState();
  const promptEvent = useInstallPrompt();
  const shouldReduceMotion = useReducedMotion();
  if (!open) return null;

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  // Precedence: desktop → QR (owner decision 2), else captured prompt →
  // native Install, else iOS → Share instructions, else generic mobile.
  const action = isDesktop() ? (
    <div className="flex flex-col items-center gap-4">
      <div className="bg-surface-elevated p-4">
        <QrCode value={origin} size={200} />
      </div>
      <p className="font-sans text-caption uppercase tracking-wide text-text-secondary">
        Scan to open on your phone
      </p>
    </div>
  ) : promptEvent ? (
    <button
      type="button"
      onClick={async () => {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") clearInstallPrompt();
      }}
      className="dw-focus border border-text-primary px-6 py-3 font-sans text-caption uppercase tracking-wide text-text-primary"
    >
      Install app
    </button>
  ) : isIos() ? (
    <p className="font-sans text-caption uppercase tracking-wide text-text-secondary">
      Share → Add to Home Screen
    </p>
  ) : (
    <p className="font-sans text-caption uppercase tracking-wide text-text-secondary">
      Add to Home Screen via your browser menu
    </p>
  );

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Install Digital Wardrobe"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-10 bg-surface px-6 text-center"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
    >
      <header className="flex flex-col gap-2">
        <p className="font-sans text-caption uppercase tracking-wide text-text-secondary">
          Digital Wardrobe
        </p>
        <h1 className="font-sans text-body uppercase tracking-wide text-text-primary">
          Install to continue
        </h1>
      </header>

      {action}

      <button
        type="button"
        onClick={dismiss}
        className="dw-focus font-sans text-caption uppercase tracking-wide text-text-secondary underline underline-offset-4"
      >
        Continue in browser →
      </button>
    </motion.div>
  );
}
