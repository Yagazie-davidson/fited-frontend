import { describe, expect, it, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { Builder } from "./builder";
import type { SessionSnapshot } from "@/lib/session-types";

const contributeMock = vi.fn();
vi.mock("@/lib/sessions-api", () => ({
  contribute: (...a: unknown[]) => contributeMock(...a),
  skipTurn: vi.fn(),
}));
vi.mock("./session-canvas", () => ({ SessionCanvas: () => <div data-testid="canvas" /> }));

function snap(over: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    id: "s1", code: "ABC123XYZ", title: "t", status: "ACTIVE", hostId: "host", turnCursor: 0,
    activeParticipantId: "p-host", outfitId: null,
    participants: [
      { id: "p-host", userId: "host", role: "HOST", turnOrder: 0, status: "ACTIVE", displayName: "Dav", avatarUrl: null },
      { id: "p-jake", userId: "jake", role: "PARTICIPANT", turnOrder: 1, status: "JOINED", displayName: "Jake", avatarUrl: null },
    ],
    pool: [
      { itemId: "i1", name: "White shirt", categoryId: "c", originalPublicId: "o1", cutoutPublicId: "c1", dominantHex: "#fff", used: false },
    ],
    contributions: [], ...over,
  };
}

describe("Builder", () => {
  it("on my turn, picking an item then submitting contributes it", async () => {
    contributeMock.mockResolvedValue({ ok: true, data: snap({ turnCursor: 1 }) });
    const { getByText, getByRole } = render(<Builder snapshot={snap()} myUserId="host" />);
    fireEvent.click(getByText("White shirt"));
    fireEvent.click(getByRole("button", { name: /submit/i }));
    await waitFor(() =>
      expect(contributeMock).toHaveBeenCalledWith(
        "ABC123XYZ",
        expect.objectContaining({ itemId: "i1", expectedCursor: 0 }),
      ),
    );
  });

  it("as a spectator shows whose turn it is and no submit", () => {
    const { getByText, queryByRole } = render(<Builder snapshot={snap()} myUserId="jake" />);
    expect(getByText(/waiting for dav/i)).toBeTruthy();
    expect(queryByRole("button", { name: /submit/i })).toBeNull();
  });
});
