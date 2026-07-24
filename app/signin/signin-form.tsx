"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { requestMagicLink } from "@/lib/api-client";
import { deriveMailboxUrl } from "@/lib/mailbox";

type FormState =
  | { phase: "idle" }
  | { phase: "submitting" }
  | { phase: "sent"; email: string }
  | { phase: "error"; message: string };

// Apple-style press feedback: the control tracks the press down on pointer-down
// (Designing Fluid Interfaces §1 response, §10 tap) and springs back on release.
// Motion's `whileTap` fires on press; a bounce-free spring keeps it crisp rather
// than toy-like, since a button press carries no momentum of its own.
const PRESS_SPRING = { type: "spring", bounce: 0, duration: 0.25 } as const;

export function SignInForm({
  googleHref,
  initialErrorMessage,
}: {
  googleHref: string;
  initialErrorMessage: string | null;
}) {
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<FormState>(
    initialErrorMessage ? { phase: "error", message: initialErrorMessage } : { phase: "idle" },
  );

  // Reduced motion keeps the ink/colour feedback but drops the transform.
  const pressProps = reduceMotion ? {} : { whileTap: { scale: 0.97 }, transition: PRESS_SPRING };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ phase: "submitting" });
    const result = await requestMagicLink(email);
    setState(result.ok ? { phase: "sent", email } : { phase: "error", message: result.message });
  }

  if (state.phase === "sent") {
    const mailboxUrl = deriveMailboxUrl(state.email);
    return (
      <motion.div
        role="status"
        className="flex w-full flex-col items-center gap-4 text-center"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduceMotion ? { duration: 0.2 } : { type: "spring", bounce: 0, duration: 0.4 }}
      >
        {/* Completion moment (§16 feedback): the check lands with a little bounce
            — the one place overshoot is earned, because it reads as arrival. */}
        <motion.span
          aria-hidden
          className="flex size-12 items-center justify-center rounded-full bg-accent text-white"
          initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={reduceMotion ? undefined : { type: "spring", bounce: 0.4, duration: 0.5, delay: 0.05 }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="size-5"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </motion.span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-h1 font-semibold tracking-tight text-text-primary">Check your email</h1>
          <p className="text-body text-text-secondary">
            We sent a sign-in link to {state.email}. It expires in 15 minutes.
          </p>
        </div>
        {mailboxUrl && (
          <motion.a
            href={mailboxUrl}
            target="_blank"
            rel="noreferrer"
            className="dw-focus mt-1 flex h-12 w-full items-center justify-center rounded-[14px] border border-border-hairline bg-surface-elevated px-4 text-body font-medium text-text-primary"
            {...pressProps}
          >
            Open Mail
          </motion.a>
        )}
      </motion.div>
    );
  }

  const isSubmitting = state.phase === "submitting";

  return (
    <div className="flex w-full flex-col gap-5">
      {state.phase === "error" && (
        <motion.p
          role="alert"
          className="text-small text-danger"
          initial={reduceMotion ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {state.message}
        </motion.p>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {/* Floating-label field: the label rests centred like a placeholder, then
            springs up and shrinks once the field is focused or filled. On focus
            the border inks in and a soft ink ring grows (§1 response, §7 craft). */}
        <div className="relative">
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder=" "
            required
            value={email}
            disabled={isSubmitting}
            onChange={(event) => setEmail(event.target.value)}
            className="peer h-14 w-full rounded-[14px] border border-border-hairline bg-surface px-4 pb-1 pt-6 text-body text-text-primary transition-[border-color,box-shadow] duration-200 ease-out placeholder:text-transparent focus:border-text-primary focus:outline-none focus:ring-4 focus:ring-black/10 disabled:opacity-60"
          />
          <label
            htmlFor="email"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-body text-text-secondary transition-all duration-200 ease-out peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-caption peer-focus:font-medium peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-caption peer-[:not(:placeholder-shown)]:font-medium"
          >
            Email
          </label>
        </div>

        <motion.button
          type="submit"
          disabled={isSubmitting}
          className="dw-focus flex h-14 w-full items-center justify-center gap-2 rounded-[14px] bg-accent px-4 text-body font-medium text-white transition-opacity disabled:opacity-60"
          {...pressProps}
        >
          {isSubmitting ? (
            <>
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                className="size-4 animate-spin motion-reduce:animate-none"
              >
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.5" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              Sending…
            </>
          ) : (
            "Continue with email"
          )}
        </motion.button>
      </form>

      <div className="flex items-center gap-4 text-caption text-text-secondary">
        <span className="h-px flex-1 bg-border-hairline" />
        or
        <span className="h-px flex-1 bg-border-hairline" />
      </div>

      <motion.a
        href={googleHref}
        className="dw-focus flex h-14 w-full items-center justify-center rounded-[14px] border border-border-hairline bg-surface-elevated px-4 text-body font-medium text-text-primary"
        {...pressProps}
      >
        Continue with Google
      </motion.a>
    </div>
  );
}
