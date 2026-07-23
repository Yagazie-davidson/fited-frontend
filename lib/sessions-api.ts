import { apiRequest, type ApiResult } from "./api-client";
import type {
  SessionSnapshot,
  JoinableView,
  CreateSessionInput,
  ContributeInput,
} from "./session-types";

const base = "/api/v1/sessions";

export function createSession(input: CreateSessionInput): Promise<ApiResult<{ code: string; id: string }>> {
  return apiRequest<{ code: string; id: string }>(base, { method: "POST", body: input });
}

export type FetchSessionResult = { session: SessionSnapshot } | { joinable: JoinableView };

export function fetchSession(code: string): Promise<ApiResult<FetchSessionResult>> {
  return apiRequest<FetchSessionResult>(`${base}/${code}`);
}

export function joinSession(code: string): Promise<ApiResult<SessionSnapshot>> {
  return apiRequest<{ session: SessionSnapshot }>(`${base}/${code}/join`, { method: "POST" }).then((r) =>
    r.ok ? { ok: true, data: r.data.session } : r,
  );
}

export function removeParticipant(code: string, participantId: string): Promise<ApiResult<SessionSnapshot>> {
  return apiRequest<{ session: SessionSnapshot }>(`${base}/${code}/participants/${participantId}`, {
    method: "DELETE",
  }).then((r) => (r.ok ? { ok: true, data: r.data.session } : r));
}

export function startSession(code: string): Promise<ApiResult<SessionSnapshot>> {
  return apiRequest<{ session: SessionSnapshot }>(`${base}/${code}/start`, { method: "POST" }).then((r) =>
    r.ok ? { ok: true, data: r.data.session } : r,
  );
}

export function contribute(code: string, input: ContributeInput): Promise<ApiResult<SessionSnapshot>> {
  return apiRequest<SessionSnapshot>(`${base}/${code}/contributions`, { method: "POST", body: input });
}

export function skipTurn(code: string): Promise<ApiResult<SessionSnapshot>> {
  return apiRequest<{ session: SessionSnapshot }>(`${base}/${code}/skip`, { method: "POST" }).then((r) =>
    r.ok ? { ok: true, data: r.data.session } : r,
  );
}

export function saveSession(
  code: string,
  name?: string,
): Promise<ApiResult<{ snapshot: SessionSnapshot; outfitId: string }>> {
  return apiRequest<{ snapshot: SessionSnapshot; outfitId: string }>(`${base}/${code}/save`, {
    method: "POST",
    ...(name !== undefined ? { body: { name } } : { body: {} }),
  });
}
