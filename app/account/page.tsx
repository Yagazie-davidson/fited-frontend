import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { AccountShell } from "./account-shell";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

export default async function AccountPage() {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);

  // proxy.ts already redirected here for the common case (no cookie at all);
  // this is the real check spec's "route guards" wording actually needs —
  // a stale/expired/revoked cookie that has a value but isn't a live
  // session must still bounce to /signin, and only a real GET /v1/me call
  // (not cookie presence) can tell the difference.
  const user = await getSessionUser(
    sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : undefined,
  );
  if (!user) {
    redirect("/signin?redirect=%2Faccount");
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-5 pt-10 pb-28 md:px-8">
      {/* Tab bar already labels this destination "Settings" (M6) — matches
          wardrobe/outfits in dropping a redundant on-page title. */}
      <AccountShell user={user} />
    </main>
  );
}
