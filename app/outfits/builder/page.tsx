import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { BuilderView } from "./builder-view";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

export default async function BuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);
  const user = await getSessionUser(
    sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : undefined,
  );
  if (!user) {
    redirect("/signin?redirect=%2Foutfits%2Fbuilder");
  }
  const { edit } = await searchParams;
  return <BuilderView editId={edit ?? null} />;
}
