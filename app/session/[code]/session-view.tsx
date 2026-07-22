"use client";

import { useEffect } from "react";
import type { SessionSnapshot } from "@/lib/session-types";
import { connectSessionEvents } from "@/lib/session-events";
import { useSessionStore } from "./store";
import { Lobby } from "./lobby";
import { Builder } from "./builder";
import { Completion } from "./completion";

export function SessionView({
  initialSnapshot,
  myUserId,
}: {
  initialSnapshot: SessionSnapshot;
  myUserId: string;
}) {
  const snapshot = useSessionStore((s) => s.snapshot) ?? initialSnapshot;
  const setSnapshot = useSessionStore((s) => s.setSnapshot);
  const applyEvent = useSessionStore((s) => s.applyEvent);

  useEffect(() => {
    setSnapshot(initialSnapshot);
    const close = connectSessionEvents(initialSnapshot.code, applyEvent);
    return close;
  }, [initialSnapshot, setSnapshot, applyEvent]);

  if (snapshot.status === "ACTIVE") return <Builder snapshot={snapshot} myUserId={myUserId} />;
  if (snapshot.status === "COMPLETED") return <Completion snapshot={snapshot} myUserId={myUserId} />;
  if (snapshot.status === "CANCELLED") {
    return <main className="p-8 text-center">This session was cancelled.</main>;
  }
  return <Lobby snapshot={snapshot} myUserId={myUserId} />;
}
