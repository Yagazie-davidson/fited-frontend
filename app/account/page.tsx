import Link from "next/link";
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
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-16 px-6 py-24 md:px-12">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <p className="font-mono text-caption uppercase tracking-[0.2em] text-text-secondary">
          The back office
        </p>
        <h1 className="font-display text-display italic text-text-primary">Your account</h1>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/wardrobe"
            className="dw-sticker dw-focus rounded-full px-6 py-3 font-mono text-small font-bold uppercase tracking-wider text-text-primary"
          >
            Wardrobe
          </Link>
          <Link
            href="/outfits"
            className="dw-sticker dw-focus rounded-full px-6 py-3 font-mono text-small font-bold uppercase tracking-wider text-text-primary"
          >
            Outfits
          </Link>
        </div>
      </div>
      <AccountShell user={user} />
    </main>
  );
}
