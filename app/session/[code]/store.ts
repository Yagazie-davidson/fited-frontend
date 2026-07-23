import { create } from "zustand";
import type { SessionSnapshot } from "@/lib/session-types";

export interface SessionState {
  snapshot: SessionSnapshot | null;
}

export interface SessionEvent {
  type: string;
  data: unknown;
}

// Every server event carries the full post-mutation snapshot (see API design),
// so the reducer is uniform: known event → replace snapshot; unknown → no-op.
const SNAPSHOT_EVENTS = new Set([
  "snapshot",
  "participant-joined",
  "participant-removed",
  "session-started",
  "turn-changed",
  "item-added",
  "session-completed",
  "session-cancelled",
  "session-saved",
]);

export function reduce(state: SessionState, event: SessionEvent): SessionState {
  if (!SNAPSHOT_EVENTS.has(event.type)) return state;
  return { snapshot: event.data as SessionSnapshot };
}

export function selectActiveParticipant(s: SessionState) {
  if (!s.snapshot) return null;
  return s.snapshot.participants.find((p) => p.id === s.snapshot!.activeParticipantId) ?? null;
}

export function selectIsMyTurn(s: SessionState, myUserId: string): boolean {
  const active = selectActiveParticipant(s);
  return !!active && active.userId === myUserId;
}

interface SessionStore extends SessionState {
  setSnapshot: (snapshot: SessionSnapshot) => void;
  applyEvent: (event: SessionEvent) => void;
}

export const useSessionStore = create<SessionStore>((set) => ({
  snapshot: null,
  setSnapshot: (snapshot) => set({ snapshot }),
  applyEvent: (event) => set((state) => reduce(state, event)),
}));
