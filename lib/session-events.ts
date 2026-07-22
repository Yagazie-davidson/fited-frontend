export const SESSION_EVENT_TYPES = [
  "snapshot",
  "participant-joined",
  "participant-removed",
  "session-started",
  "turn-changed",
  "item-added",
  "session-completed",
  "session-cancelled",
  "session-saved",
] as const;

export interface SessionEvent {
  type: string;
  data: unknown;
}

/**
 * Opens an EventSource to the session's SSE stream. The browser handles
 * reconnection automatically; the server re-emits a `snapshot` on each connect,
 * so a dropped connection self-heals. Returns a close fn for cleanup.
 */
export function connectSessionEvents(code: string, onEvent: (e: SessionEvent) => void): () => void {
  const source = new EventSource(`/api/v1/sessions/${code}/events`);
  for (const type of SESSION_EVENT_TYPES) {
    source.addEventListener(type, (e) => {
      try {
        onEvent({ type, data: JSON.parse((e as MessageEvent).data) });
      } catch {
        /* ignore a malformed frame; the next snapshot re-syncs */
      }
    });
  }
  return () => source.close();
}
