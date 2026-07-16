import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { WardrobeView } from "./wardrobe-view";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

export default async function WardrobePage() {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);

  // Same real-session check as /account: proxy.ts only guards on cookie
  // presence, so a stale/expired cookie must still bounce to /signin here.
  const user = await getSessionUser(
    sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : undefined,
  );
  if (!user) {
    redirect("/signin?redirect=%2Fwardrobe");
  }

  return <WardrobeView />;
}
