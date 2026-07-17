"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { deleteAccount, signOut, signOutAll } from "@/lib/api-client";
import { purgeLocalData } from "@/lib/purge-local-data";
import type { ApiSessionUser } from "@/lib/session";

const DELETE_CONFIRMATION_PHRASE = "delete my account";

type ViewState =
  | { view: "idle" }
  | { view: "busy" }
  | { view: "confirming-delete" }
  | { view: "error"; message: string };

export function AccountShell({ user }: { user: ApiSessionUser }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, setState] = useState<ViewState>({ view: "idle" });
  const [confirmText, setConfirmText] = useState("");

  // Purge only after the server confirms: a failed sign-out leaves the
  // session (and thus the local caches) intact. See lib/purge-local-data.ts.
  async function handleSignOut() {
    setState({ view: "busy" });
    const result = await signOut();
    if (!result.ok) {
      setState({ view: "error", message: result.message });
      return;
    }
    await purgeLocalData(queryClient);
    router.push("/signin");
  }

  async function handleSignOutAll() {
    setState({ view: "busy" });
    const result = await signOutAll();
    if (!result.ok) {
      setState({ view: "error", message: result.message });
      return;
    }
    await purgeLocalData(queryClient);
    router.push("/signin");
  }

  async function handleConfirmDelete() {
    setState({ view: "busy" });
    const result = await deleteAccount();
    if (!result.ok) {
      setState({ view: "error", message: result.message });
      return;
    }
    await purgeLocalData(queryClient);
    router.push("/signin");
  }

  const isConfirmed = confirmText.trim().toLowerCase() === DELETE_CONFIRMATION_PHRASE;
  const isBusy = state.view === "busy";

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      {state.view === "error" && (
        <p role="alert" className="text-small text-danger">
          {state.message}
        </p>
      )}

      <div className="flex flex-col gap-1 text-center">
        <p className="text-body font-medium text-text-primary">{user.displayName ?? user.email}</p>
        <p className="font-mono text-caption text-text-secondary">{user.email}</p>
      </div>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isBusy}
          className="dw-focus rounded-sm border border-text-primary px-4 py-3 text-caption font-medium uppercase tracking-wide text-text-primary disabled:opacity-60"
        >
          Sign out
        </button>
        <button
          type="button"
          onClick={handleSignOutAll}
          disabled={isBusy}
          className="dw-focus rounded-sm border border-text-primary px-4 py-3 text-caption font-medium uppercase tracking-wide text-text-primary disabled:opacity-60"
        >
          Sign out everywhere
        </button>
      </div>

      {state.view === "confirming-delete" ? (
        <div className="flex flex-col gap-3 rounded-md border border-danger/40 p-4">
          <p className="text-small text-text-secondary">
            This permanently deletes your account and everything in it. Type{" "}
            <span className="font-medium text-text-primary">{DELETE_CONFIRMATION_PHRASE}</span> to
            confirm.
          </p>
          <label htmlFor="delete-confirm" className="text-caption font-medium uppercase text-text-secondary">
            Type &ldquo;{DELETE_CONFIRMATION_PHRASE}&rdquo; to confirm
          </label>
          <input
            id="delete-confirm"
            type="text"
            value={confirmText}
            disabled={isBusy}
            onChange={(event) => setConfirmText(event.target.value)}
            className="dw-focus rounded-sm border border-border-hairline bg-surface-elevated px-4 py-3 text-body text-text-primary"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setState({ view: "idle" });
                setConfirmText("");
              }}
              disabled={isBusy}
              className="dw-focus flex-1 rounded-sm border border-text-primary px-4 py-3 text-caption font-medium uppercase tracking-wide text-text-primary disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={!isConfirmed || isBusy}
              className="dw-focus flex-1 rounded-sm bg-danger px-4 py-3 text-caption font-medium uppercase tracking-wide text-white disabled:opacity-60"
            >
              Permanently delete
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setState({ view: "confirming-delete" })}
          disabled={isBusy}
          className="dw-focus text-caption font-medium uppercase text-danger underline underline-offset-2 disabled:opacity-60"
        >
          Delete account
        </button>
      )}
    </div>
  );
}
