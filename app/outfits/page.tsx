import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { OutfitsView } from "./outfits-view";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

export default async function OutfitsPage() {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);
  const user = await getSessionUser(
    sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : undefined,
  );
  if (!user) {
    redirect("/signin?redirect=%2Foutfits");
  }
  return <OutfitsView />;
}
