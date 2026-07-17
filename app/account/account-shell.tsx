"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { deleteAccount, signOut, signOutAll, updateProfile } from "@/lib/api-client";
import { APP_VERSION } from "@/lib/app-version";
import { purgeLocalData } from "@/lib/purge-local-data";
import type { ApiSessionUser } from "@/lib/session";
import { InstallRow } from "@/components/pwa/install-row";

const DELETE_CONFIRMATION_PHRASE = "delete my account";

type ViewState =
  | { view: "idle" }
  | { view: "busy" }
  | { view: "editing-name" }
  | { view: "confirming-delete" }
  | { view: "error"; message: string };

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="border-b border-border-hairline pb-2 font-mono text-caption uppercase tracking-wide text-text-secondary">
      {children}
    </h2>
  );
}

export function AccountShell({ user }: { user: ApiSessionUser }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, setState] = useState<ViewState>({ view: "idle" });
  const [confirmText, setConfirmText] = useState("");
  // The server component fetched `user` once; profile edits keep a local copy
  // current without a page reload.
  const [profile, setProfile] = useState(user);
  const [nameDraft, setNameDraft] = useState(user.displayName ?? "");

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

  async function handleSaveName() {
    setState({ view: "busy" });
    const trimmed = nameDraft.trim();
    const result = await updateProfile(trimmed === "" ? null : trimmed);
    if (!result.ok) {
      setState({ view: "error", message: result.message });
      return;
    }
    setProfile(result.data.user);
    setNameDraft(result.data.user.displayName ?? "");
    setState({ view: "idle" });
  }

  const isConfirmed = confirmText.trim().toLowerCase() === DELETE_CONFIRMATION_PHRASE;
  const isBusy = state.view === "busy";
  const authMethods = profile.authMethods ?? ["EMAIL"];

  return (
    <div className="flex w-full max-w-sm flex-col gap-10">
      {state.view === "error" && (
        <p role="alert" className="text-small text-danger">
          {state.message}
        </p>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="settings-profile">
        <SectionHeading>
          <span id="settings-profile">Profile</span>
        </SectionHeading>
        {state.view === "editing-name" ? (
          <div className="flex flex-col gap-3">
            <label
              htmlFor="display-name"
              className="text-caption font-medium uppercase text-text-secondary"
            >
              Display name
            </label>
            <input
              id="display-name"
              type="text"
              value={nameDraft}
              disabled={isBusy}
              maxLength={80}
              onChange={(event) => setNameDraft(event.target.value)}
              className="dw-focus rounded-sm border border-border-hairline bg-surface-elevated px-4 py-3 text-body text-text-primary"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setNameDraft(profile.displayName ?? "");
                  setState({ view: "idle" });
                }}
                disabled={isBusy}
                className="dw-focus flex-1 rounded-sm border border-text-primary px-4 py-3 text-caption font-medium uppercase tracking-wide text-text-primary disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveName}
                disabled={isBusy}
                className="dw-focus flex-1 rounded-sm bg-accent px-4 py-3 text-caption font-medium uppercase tracking-wide text-white disabled:opacity-60"
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="truncate text-body font-medium text-text-primary">
                {profile.displayName ?? "—"}
              </p>
              <p className="truncate font-mono text-caption text-text-secondary">{profile.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setState({ view: "editing-name" })}
              disabled={isBusy}
              className="dw-focus text-caption font-medium uppercase tracking-wide text-text-primary underline underline-offset-2 disabled:opacity-60"
            >
              Edit
            </button>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="settings-methods">
        <SectionHeading>
          <span id="settings-methods">Sign-in methods</span>
        </SectionHeading>
        <ul className="flex flex-col gap-2">
          <li className="font-mono text-caption uppercase tracking-wide text-text-primary">
            Email — magic link
          </li>
          {authMethods.includes("GOOGLE") && (
            <li className="font-mono text-caption uppercase tracking-wide text-text-primary">
              Google — connected
            </li>
          )}
        </ul>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="settings-sessions">
        <SectionHeading>
          <span id="settings-sessions">Sessions</span>
        </SectionHeading>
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
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="settings-app">
        <SectionHeading>
          <span id="settings-app">App</span>
        </SectionHeading>
        <InstallRow />
        <p className="font-mono text-caption text-text-secondary">Version {APP_VERSION}</p>
      </section>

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
