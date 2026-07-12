import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { HomeContent } from "./home-content";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

export default async function Home() {
  // `/` is where both the magic-link verify flow and the Google OAuth
  // callback land a freshly-signed-in browser (fited-api's
  // GET /v1/auth/google/callback redirects straight to WEB_APP_URL, i.e.
  // this root), so it has to be session-aware rather than purely public.
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);
  const user = await getSessionUser(
    sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : undefined,
  );
  if (user) {
    redirect("/account");
  }

  return <HomeContent />;
}
