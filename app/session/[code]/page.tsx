import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { SessionView } from "./session-view";
import type { SessionSnapshot, JoinableView } from "@/lib/session-types";
import { JoinGate } from "./join-gate";

const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

async function fetchInitial(code: string, cookieHeader: string) {
  const apiUrl = process.env.API_URL ?? "http://localhost:4000";
  const res = await fetch(`${apiUrl}/v1/sessions/${code}`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as { session?: SessionSnapshot; joinable?: JoinableView };
}

export default async function SessionPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME);
  const cookieHeader = sessionCookie ? `${SESSION_COOKIE_NAME}=${sessionCookie.value}` : "";

  const user = await getSessionUser(cookieHeader || undefined);
  if (!user) {
    redirect(`/signin?redirect=${encodeURIComponent(`/session/${code}`)}`);
  }

  const initial = await fetchInitial(code, cookieHeader);
  if (!initial) return <main className="p-8 text-center">Session not found.</main>;

  if (initial.joinable) return <JoinGate view={initial.joinable} />;
  return <SessionView initialSnapshot={initial.session!} myUserId={user!.id} />;
}
