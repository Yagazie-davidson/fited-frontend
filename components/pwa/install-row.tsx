"use client";

import { clearInstallPrompt, isIos, isStandalone, useInstallPrompt } from "@/lib/install-prompt";

// Settings "App" section row (M6 spec §1): Chromium re-triggers the captured
// native prompt; iOS gets terse instructions (no install event there); an
// already-installed app, or a browser we can't help, gets nothing.
export function InstallRow() {
  const promptEvent = useInstallPrompt();
  if (isStandalone()) return null;

  if (promptEvent) {
    return (
      <button
        type="button"
        onClick={async () => {
          await promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          if (choice.outcome === "accepted") clearInstallPrompt();
        }}
        className="dw-focus w-full border border-text-primary px-4 py-3 text-left font-mono text-caption uppercase tracking-wide text-text-primary"
      >
        Install app
      </button>
    );
  }

  if (isIos()) {
    return (
      <p className="font-mono text-caption uppercase tracking-wide text-text-secondary">
        Install: Share → Add to Home Screen
      </p>
    );
  }

  return null;
}
