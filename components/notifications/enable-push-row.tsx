"use client";

import { useEffect, useState } from "react";
import { checkPushSubscribed, isPushSupported, subscribeToPush } from "@/lib/push";

// Settings "App" section row, alongside InstallRow: lets a user opt into web
// push from a real button click, which is what Safari/Firefox require to
// even show the permission prompt (subscribeToPush's requestPermission call
// silently no-ops without a user gesture backing it).
export function EnablePushRow() {
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isPushSupported()) return;
    checkPushSubscribed().then(setSubscribed);
  }, []);

  if (!isPushSupported()) return null;

  if (subscribed) {
    return (
      <p className="font-mono text-caption uppercase tracking-wide text-text-secondary">
        Notifications enabled
      </p>
    );
  }

  async function handleClick() {
    setBusy(true);
    setError(null);
    const result = await subscribeToPush();
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setSubscribed(true);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="dw-focus w-full border border-text-primary px-4 py-3 text-left font-mono text-caption uppercase tracking-wide text-text-primary disabled:opacity-60"
      >
        Enable notifications
      </button>
      {error && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
