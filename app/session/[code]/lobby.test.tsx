import { describe, expect, it, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { Lobby } from "./lobby";
import type { SessionSnapshot } from "@/lib/session-types";

const startMock = vi.fn();
vi.mock("@/lib/sessions-api", () => ({
  startSession: (...a: unknown[]) => startMock(...a),
  removeParticipant: vi.fn(),
}));

function snap(over: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    id: "s1", code: "ABC123XYZ", title: "Friday fit", status: "LOBBY", hostId: "host",
    turnCursor: 0, activeParticipantId: null, outfitId: null,
    participants: [
      { id: "p-host", userId: "host", role: "HOST", turnOrder: 0, status: "JOINED", displayName: "Dav", avatarUrl: null },
      { id: "p-jake", userId: "jake", role: "PARTICIPANT", turnOrder: 0, status: "JOINED", displayName: "Jake", avatarUrl: null },
    ],
    pool: [], contributions: [], ...over,
  };
}

describe("Lobby", () => {
  it("host sees Start and can start", async () => {
    startMock.mockResolvedValue({ ok: true, data: snap({ status: "ACTIVE" }) });
    const { getByRole } = render(<Lobby snapshot={snap()} myUserId="host" />);
    fireEvent.click(getByRole("button", { name: /start session/i }));
    await waitFor(() => expect(startMock).toHaveBeenCalledWith("ABC123XYZ"));
  });

  it("a participant does not see Start", () => {
    const { queryByRole } = render(<Lobby snapshot={snap()} myUserId="jake" />);
    expect(queryByRole("button", { name: /start session/i })).toBeNull();
  });
});
