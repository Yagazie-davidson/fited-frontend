import { describe, expect, it } from "vitest";
import { reduce, selectIsMyTurn, type SessionState } from "./store";
import type { SessionSnapshot } from "@/lib/session-types";

function snap(over: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    id: "s1", code: "ABC123XYZ", title: "t", status: "ACTIVE", hostId: "host",
    turnCursor: 0, activeParticipantId: "p-host", outfitId: null,
    participants: [
      { id: "p-host", userId: "host", role: "HOST", turnOrder: 0, status: "ACTIVE", displayName: "Dav", avatarUrl: null },
      { id: "p-jake", userId: "jake", role: "PARTICIPANT", turnOrder: 1, status: "JOINED", displayName: "Jake", avatarUrl: null },
    ],
    pool: [], contributions: [], ...over,
  };
}

describe("reduce", () => {
  it("snapshot event replaces the whole state", () => {
    const state: SessionState = { snapshot: snap() };
    const next = reduce(state, { type: "snapshot", data: snap({ status: "COMPLETED" }) });
    expect(next.snapshot!.status).toBe("COMPLETED");
  });

  it("any mutation event carrying a snapshot replaces state", () => {
    const state: SessionState = { snapshot: snap() };
    const next = reduce(state, { type: "turn-changed", data: snap({ turnCursor: 1, activeParticipantId: "p-jake" }) });
    expect(next.snapshot!.turnCursor).toBe(1);
    expect(next.snapshot!.activeParticipantId).toBe("p-jake");
  });

  it("ignores an unknown event and keeps state", () => {
    const state: SessionState = { snapshot: snap() };
    expect(reduce(state, { type: "nope", data: null })).toBe(state);
  });
});

describe("selectIsMyTurn", () => {
  it("is true when the active participant is me", () => {
    expect(selectIsMyTurn({ snapshot: snap() }, "host")).toBe(true);
    expect(selectIsMyTurn({ snapshot: snap() }, "jake")).toBe(false);
  });
});
