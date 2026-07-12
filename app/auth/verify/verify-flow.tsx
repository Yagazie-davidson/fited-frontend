"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { checkMagicLinkToken, consumeMagicLinkToken } from "@/lib/api-client";

type VerifyState =
  | { phase: "checking" }
  | { phase: "ready" }
  | { phase: "consuming" }
  | { phase: "expired" }
  | { phase: "invalid" }
  | { phase: "error"; message: string };

// spec §6.2 step 5: GET only checks token status (never consumes), so a mail
// client's link-prefetch scanner can't burn a single-use link by following
// it. Consuming happens only via an explicit click on the "Continue" button
// below — deliberately not an automatic POST once the check comes back
// "valid" — so the prefetch defense holds even against a scanner that
// executes this page's JS, not just ones that do a plain HTTP GET.
export function VerifyFlow({ token }: { token: string | null }) {
  const router = useRouter();
  const [state, setState] = useState<VerifyState>(
    token ? { phase: "checking" } : { phase: "invalid" },
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    void (async () => {
      const result = await checkMagicLinkToken(token);
      if (cancelled) return;

      if (!result.ok) {
        setState({ phase: "error", message: result.message });
        return;
      }
      if (result.data.status === "valid") setState({ phase: "ready" });
      else if (result.data.status === "expired") setState({ phase: "expired" });
      else setState({ phase: "invalid" });
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleContinue() {
    if (!token) return;
    setState({ phase: "consuming" });
    const result = await consumeMagicLinkToken(token);
    if (!result.ok) {
      setState(result.code === "MAGIC_LINK_EXPIRED" ? { phase: "expired" } : { phase: "invalid" });
      return;
    }
    router.replace("/account");
  }

  if (state.phase === "checking" || state.phase === "consuming") {
    return (
      <p role="status" className="text-body text-text-secondary">
        Signing you in…
      </p>
    );
  }

  if (state.phase === "ready") {
    return (
      <div role="status" className="flex flex-col items-center gap-4 text-center">
        <p className="text-body text-text-secondary">Signing you in…</p>
        <button
          type="button"
          onClick={handleContinue}
          className="rounded-md bg-accent px-4 py-3 text-body font-medium text-white"
        >
          Continue
        </button>
      </div>
    );
  }

  if (state.phase === "expired" || state.phase === "invalid") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <p role="alert" className="text-body text-danger">
          {state.phase === "expired"
            ? "This link has expired."
            : "This link is invalid."}
        </p>
        <a href="/signin" className="text-small font-medium text-accent">
          Request a new link
        </a>
      </div>
    );
  }

  return (
    <p role="alert" className="text-body text-danger">
      {state.message}
    </p>
  );
}
