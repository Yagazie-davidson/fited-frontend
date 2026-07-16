"use client";

import { useState, type FormEvent } from "react";
import { requestMagicLink } from "@/lib/api-client";
import { deriveMailboxUrl } from "@/lib/mailbox";

type FormState =
  | { phase: "idle" }
  | { phase: "submitting" }
  | { phase: "sent"; email: string }
  | { phase: "error"; message: string };

export function SignInForm({
  googleHref,
  initialErrorMessage,
}: {
  googleHref: string;
  initialErrorMessage: string | null;
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<FormState>(
    initialErrorMessage ? { phase: "error", message: initialErrorMessage } : { phase: "idle" },
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ phase: "submitting" });
    const result = await requestMagicLink(email);
    setState(result.ok ? { phase: "sent", email } : { phase: "error", message: result.message });
  }

  if (state.phase === "sent") {
    const mailboxUrl = deriveMailboxUrl(state.email);
    return (
      <div className="flex flex-col items-center gap-3 text-center" role="status">
        <h1 className="font-display text-h1 italic text-text-primary">Check your email</h1>
        <p className="text-body text-text-secondary">
          We sent a sign-in link to {state.email}. It expires in 15 minutes.
        </p>
        {mailboxUrl && (
          <a
            href={mailboxUrl}
            target="_blank"
            rel="noreferrer"
            className="text-small font-medium text-accent"
          >
            Open Mail
          </a>
        )}
      </div>
    );
  }

  const isSubmitting = state.phase === "submitting";

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      {state.phase === "error" && (
        <p role="alert" className="text-small text-danger">
          {state.message}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="font-mono text-caption uppercase tracking-wider text-text-secondary">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            disabled={isSubmitting}
            onChange={(event) => setEmail(event.target.value)}
            className="dw-focus rounded-md border border-border-ink bg-surface-elevated px-4 py-3 text-body text-text-primary"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="dw-sticker dw-focus rounded-md bg-accent px-4 py-3 font-mono text-small font-bold uppercase tracking-wider text-white disabled:opacity-60"
        >
          {isSubmitting ? "Sending…" : "Continue with email"}
        </button>
      </form>

      <div className="flex items-center gap-3 text-caption text-text-secondary">
        <span className="h-px flex-1 bg-border-hairline" />
        or
        <span className="h-px flex-1 bg-border-hairline" />
      </div>

      <a
        href={googleHref}
        className="dw-sticker dw-focus rounded-md px-4 py-3 text-center font-mono text-small font-bold uppercase tracking-wider text-text-primary"
      >
        Continue with Google
      </a>
    </div>
  );
}
