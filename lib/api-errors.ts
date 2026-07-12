// Reasons fited-api's `GET /v1/auth/google/callback` can redirect back to
// `/signin?error=...` with — see fited-api/src/routes/auth.ts and
// complete-google-signin.ts. Kept as a plain string union (not imported
// across the repo boundary) since fited-web and fited-api are separate
// repos/toolchains, not a shared package.
type GoogleCallbackErrorCode =
  | "invalid_request"
  | "google_denied"
  | "invalid_state"
  | "google_verification_failed"
  | "email_not_verified";

const MESSAGES: Record<GoogleCallbackErrorCode, string> = {
  invalid_request: "That sign-in link looks incomplete. Try continuing with Google again.",
  google_denied: "You declined access, so we couldn't sign you in with Google.",
  invalid_state: "That sign-in attempt expired. Try continuing with Google again.",
  google_verification_failed:
    "We couldn't verify your Google sign-in. Try again, or use a magic link instead.",
  email_not_verified: "Your Google account's email isn't verified yet. Use a magic link instead.",
};

const FALLBACK_MESSAGE = "Something went wrong signing you in. Try again.";

function isGoogleCallbackErrorCode(code: string): code is GoogleCallbackErrorCode {
  return code in MESSAGES;
}

export function googleCallbackErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return isGoogleCallbackErrorCode(code) ? MESSAGES[code] : FALLBACK_MESSAGE;
}
