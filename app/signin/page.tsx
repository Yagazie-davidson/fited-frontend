import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { googleCallbackErrorMessage } from "@/lib/api-errors";
import { sanitizeRedirectPath } from "@/lib/redirect-path";
import { SignInForm } from "./signin-form";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirect?: string | string[] }>;
}) {
  const params = await searchParams;
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);

  // Already signed in — don't show the form, send them where they were headed.
  const user = await getSessionUser(sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : undefined);
  if (user) {
    redirect(sanitizeRedirectPath(params.redirect));
  }

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-16 px-6 py-24 md:px-12">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <p className="font-mono text-caption uppercase tracking-[0.2em] text-text-secondary">
          Welcome back
        </p>
        <h1 className="font-display text-display italic text-text-primary">Sign in</h1>
        <p className="text-body text-text-secondary">Your wardrobe, wherever you are.</p>
      </div>
      {/* The /api/* rewrite, not the absolute API origin (M1 task 12 fix) —
          Google's registered redirect_uri now points at this web app's own
          domain (proxied to the API via the rewrite), so the OAuth
          state/PKCE and session cookies both land here rather than on the
          API's origin. See docs/ENGINEERING_SPEC.md's M1 task-12 note. */}
      <div className="dw-tape flex w-full max-w-sm justify-center rounded-lg bg-surface-elevated p-6 shadow-ambient">
        <SignInForm
          googleHref="/api/v1/auth/google"
          initialErrorMessage={googleCallbackErrorMessage(
            Array.isArray(params.error) ? (params.error[0] ?? null) : (params.error ?? null),
          )}
        />
      </div>
    </main>
  );
}
