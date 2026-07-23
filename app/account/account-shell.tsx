"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  deleteAccount,
  signOut,
  signOutAll,
  updateProfile,
} from "@/lib/api-client";
import { APP_VERSION } from "@/lib/app-version";
import { purgeLocalData } from "@/lib/purge-local-data";
import type { ApiSessionUser } from "@/lib/session";
import { InstallRow } from "@/components/pwa/install-row";
import { EnablePushRow } from "@/components/notifications/enable-push-row";
import { Sheet } from "@/components/ui/sheet";

const DELETE_CONFIRMATION_PHRASE = "delete my account";

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="border-b border-border-hairline pb-2 font-sans text-caption uppercase tracking-wide text-text-secondary">
      {children}
    </h2>
  );
}

// Profile edit and account deletion both use the same Sheet primitive as the
// wardrobe's item editor and filter panel (components/ui/sheet.tsx) — a
// spring-driven, drag-dismissible modal with a dimming scrim, rather than an
// inline section swap. Deletion in particular is the genuinely destructive,
// irreversible action a modal confirmation should be reserved for.
export function AccountShell({ user }: { user: ApiSessionUser }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  // The server component fetched `user` once; profile edits keep a local copy
  // current without a page reload.
  const [profile, setProfile] = useState(user);
  const [nameDraft, setNameDraft] = useState(user.displayName ?? "");

  // Purge only after the server confirms: a failed sign-out leaves the
  // session (and thus the local caches) intact. See lib/purge-local-data.ts.
  async function handleSignOut() {
    setBusy(true);
    setError(null);
    const result = await signOut();
    if (!result.ok) {
      setBusy(false);
      setError(result.message);
      return;
    }
    await purgeLocalData(queryClient);
    router.push("/signin");
  }

  async function handleSignOutAll() {
    setBusy(true);
    setError(null);
    const result = await signOutAll();
    if (!result.ok) {
      setBusy(false);
      setError(result.message);
      return;
    }
    await purgeLocalData(queryClient);
    router.push("/signin");
  }

  function closeEditName() {
    setNameDraft(profile.displayName ?? "");
    setError(null);
    setEditingName(false);
  }

  async function handleSaveName() {
    setBusy(true);
    setError(null);
    const trimmed = nameDraft.trim();
    const result = await updateProfile(trimmed === "" ? null : trimmed);
    setBusy(false);
    if (!result.ok) {
      // Sheet stays open (like the wardrobe item editor's inline save error)
      // so the draft and the retry path survive the failure.
      setError(result.message);
      return;
    }
    setProfile(result.data.user);
    setNameDraft(result.data.user.displayName ?? "");
    setEditingName(false);
  }

  function closeConfirmDelete() {
    setConfirmText("");
    setError(null);
    setConfirmingDelete(false);
  }

  async function handleConfirmDelete() {
    setBusy(true);
    setError(null);
    const result = await deleteAccount();
    if (!result.ok) {
      setBusy(false);
      setError(result.message);
      return;
    }
    await purgeLocalData(queryClient);
    router.push("/signin");
  }

  const isConfirmed =
    confirmText.trim().toLowerCase() === DELETE_CONFIRMATION_PHRASE;
  const authMethods = profile.authMethods ?? ["EMAIL"];

  return (
    <div className="flex w-full max-w-sm flex-col gap-10">
      {error && !editingName && !confirmingDelete && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}

      <section
        className="flex flex-col gap-3"
        aria-labelledby="settings-profile"
      >
        <SectionHeading>
          <span id="settings-profile">Profile</span>
        </SectionHeading>
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="truncate text-body font-medium text-text-primary">
              {profile.displayName ?? "—"}
            </p>
            <p className="truncate font-sans text-caption text-text-secondary">
              {profile.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditingName(true)}
            disabled={busy}
            className="dw-focus rounded-full border border-border-hairline px-4 py-1.5 text-caption font-medium uppercase tracking-wide text-text-primary transition-transform duration-150 active:scale-95 disabled:opacity-60"
          >
            Edit
          </button>
        </div>
      </section>

      <section
        className="flex flex-col gap-3"
        aria-labelledby="settings-methods"
      >
        <SectionHeading>
          <span id="settings-methods">Sign-in methods</span>
        </SectionHeading>
        <ul className="flex flex-col gap-2">
          <li className="font-sans text-caption uppercase tracking-wide text-text-primary">
            Email — magic link
          </li>
          {authMethods.includes("GOOGLE") && (
            <li className="font-sans text-caption uppercase tracking-wide text-text-primary">
              Google — connected
            </li>
          )}
        </ul>
      </section>

      <section
        className="flex flex-col gap-3"
        aria-labelledby="settings-sessions"
      >
        <SectionHeading>
          <span id="settings-sessions">Sessions</span>
        </SectionHeading>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={busy}
          className="dw-focus rounded-full border border-text-primary px-5 py-3 text-caption font-medium uppercase tracking-wide text-text-primary transition-transform duration-150 active:scale-95 disabled:opacity-60"
        >
          Sign out
        </button>
        <button
          type="button"
          onClick={handleSignOutAll}
          disabled={busy}
          className="dw-focus rounded-full border border-text-primary px-5 py-3 text-caption font-medium uppercase tracking-wide text-text-primary transition-transform duration-150 active:scale-95 disabled:opacity-60"
        >
          Sign out everywhere
        </button>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="settings-app">
        <SectionHeading>
          <span id="settings-app">App</span>
        </SectionHeading>
        <InstallRow />
        <EnablePushRow />
        <p className="font-mono text-caption text-text-secondary">
          Version {APP_VERSION}
        </p>
      </section>

      <button
        type="button"
        onClick={() => setConfirmingDelete(true)}
        disabled={busy}
        className="dw-focus self-start rounded-full border border-danger px-4 py-1.5 text-caption font-medium uppercase text-danger transition-transform duration-150 active:scale-95 disabled:opacity-60"
      >
        Delete account
      </button>

      <Sheet open={editingName} onClose={closeEditName} title="Edit profile">
        <div className="flex flex-col gap-3 pt-2">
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
            disabled={busy}
            maxLength={80}
            onChange={(event) => setNameDraft(event.target.value)}
            className="dw-focus rounded-sm border border-border-hairline bg-surface-elevated px-4 py-3 text-body text-text-primary"
          />
          {error && (
            <p role="alert" className="text-small text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={closeEditName}
              disabled={busy}
              className="dw-focus flex-1 rounded-full border border-text-primary px-4 py-3 text-caption font-medium uppercase tracking-wide text-text-primary transition-transform duration-150 active:scale-95 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveName}
              disabled={busy}
              className="dw-focus flex-1 rounded-full bg-accent px-4 py-3 text-caption font-medium uppercase tracking-wide text-white transition-transform duration-150 active:scale-95 disabled:opacity-60"
            >
              Save
            </button>
          </div>
        </div>
      </Sheet>

      <Sheet
        open={confirmingDelete}
        onClose={closeConfirmDelete}
        title="Delete account"
      >
        <div className="flex flex-col gap-3 pt-2">
          <p className="text-small text-text-secondary">
            This permanently deletes your account and everything in it. Type{" "}
            <span className="font-medium text-text-primary">
              {DELETE_CONFIRMATION_PHRASE}
            </span>{" "}
            to confirm.
          </p>
          <label
            htmlFor="delete-confirm"
            className="text-caption font-medium uppercase text-text-secondary"
          >
            Type &ldquo;{DELETE_CONFIRMATION_PHRASE}&rdquo; to confirm
          </label>
          <input
            id="delete-confirm"
            type="text"
            value={confirmText}
            disabled={busy}
            onChange={(event) => setConfirmText(event.target.value)}
            className="dw-focus rounded-sm border border-border-hairline bg-surface-elevated px-4 py-3 text-body text-text-primary"
          />
          {error && (
            <p role="alert" className="text-small text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={closeConfirmDelete}
              disabled={busy}
              className="dw-focus flex-1 rounded-full border border-text-primary px-4 py-3 text-caption font-medium uppercase tracking-wide text-text-primary transition-transform duration-150 active:scale-95 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={!isConfirmed || busy}
              className="dw-focus flex-1 rounded-full bg-danger px-4 py-3 text-caption font-medium uppercase tracking-wide text-white transition-transform duration-150 active:scale-95 disabled:opacity-60"
            >
              Permanently delete
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
