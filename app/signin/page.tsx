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
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-10 px-6 py-24 md:px-12">
      <div className="flex max-w-md flex-col items-center gap-2 text-center">
        <h1 className="text-display font-semibold tracking-tight text-text-primary">Sign in</h1>
      </div>
      {/* The /api/* rewrite, not the absolute API origin (M1 task 12 fix) —
          Google's registered redirect_uri now points at this web app's own
          domain (proxied to the API via the rewrite), so the OAuth
          state/PKCE and session cookies both land here rather than on the
          API's origin. See docs/ENGINEERING_SPEC.md's M1 task-12 note. */}
      <div className="flex w-full max-w-sm justify-center rounded-xl border border-border-hairline bg-surface-elevated p-8 shadow-ambient">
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
