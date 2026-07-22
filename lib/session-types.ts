export type SessionStatus = "DRAFT" | "LOBBY" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface SnapshotParticipant {
  id: string;
  userId: string;
  role: "HOST" | "PARTICIPANT";
  turnOrder: number;
  status: "JOINED" | "ACTIVE" | "DONE" | "REMOVED";
  displayName: string | null;
  avatarUrl: string | null;
}

export interface SnapshotPoolItem {
  itemId: string;
  name: string | null;
  categoryId: string;
  originalPublicId: string;
  cutoutPublicId: string | null;
  dominantHex: string | null;
  used: boolean;
}

export interface SnapshotContribution {
  participantId: string;
  itemId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
}

export interface SessionSnapshot {
  id: string;
  code: string;
  title: string;
  status: SessionStatus;
  hostId: string;
  turnCursor: number;
  activeParticipantId: string | null;
  outfitId: string | null;
  participants: SnapshotParticipant[];
  pool: SnapshotPoolItem[];
  contributions: SnapshotContribution[];
}

export interface JoinableView {
  code: string;
  title: string;
  hostDisplayName: string | null;
  participantCount: number;
  status: SessionStatus;
}

export interface CreateSessionInput {
  title: string;
  itemIds: string[];
}

export interface ContributeInput {
  itemId: string;
  expectedCursor: number;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  zIndex?: number;
}
