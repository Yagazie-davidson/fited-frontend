import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { CreateForm, type SelectableItem } from "./create-form";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

async function fetchItems(cookieHeader: string): Promise<SelectableItem[]> {
  const apiUrl = process.env.API_URL ?? "http://localhost:4000";
  const res = await fetch(`${apiUrl}/v1/items?limit=100`, { headers: { cookie: cookieHeader }, cache: "no-store" });
  if (!res.ok) return [];
  const body = (await res.json()) as { items: SelectableItem[] };
  return body.items;
}

export default async function NewSessionPage() {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);
  const cookieHeader = sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : "";

  const user = await getSessionUser(cookieHeader || undefined);
  if (!user) {
    redirect(`/signin?redirect=${encodeURIComponent("/session/new")}`);
  }

  const items = await fetchItems(cookieHeader);
  return <CreateForm items={items} />;
}
