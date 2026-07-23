import { apiRequest, apiRequestVoid } from "./api-client";

export type SubscribeResult =
  | { ok: true }
  | { ok: false; reason: "unsupported" | "denied" | "error"; message: string };

// VAPID public keys are base64url; PushManager.subscribe wants the raw bytes.
// Explicit Uint8Array<ArrayBuffer> return type — TS 5.7+ defaults the bare
// `Uint8Array` alias to `Uint8Array<ArrayBufferLike>`, which BufferSource
// (the applicationServerKey param type) does not accept.
function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export function isPushSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    typeof window !== "undefined" &&
    "PushManager" in window
  );
}

// Whether this browser already holds a subscription — read-only, no
// permission prompt or side effects, safe to call on mount to decide what a
// settings row should show.
export async function checkPushSubscribed(): Promise<boolean> {
  if (!isPushSupported()) return false;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  return subscription !== null;
}

/**
 * Requests notification permission, subscribes this browser to Web Push, and
 * registers the subscription with the API. No UI — invoked from the devtools
 * console during testing, and importable unchanged by a future "Enable
 * notifications" control.
 */
export async function subscribeToPush(): Promise<SubscribeResult> {
  if (!isPushSupported()) {
    return { ok: false, reason: "unsupported", message: "Push is not supported in this browser." };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { ok: false, reason: "denied", message: "Notification permission was not granted." };
  }

  const keyResult = await apiRequest<{ publicKey: string }>("/api/v1/notifications/vapid-public-key");
  if (!keyResult.ok) {
    return { ok: false, reason: "error", message: keyResult.message };
  }

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(keyResult.data.publicKey),
  });

  const saveResult = await apiRequestVoid("/api/v1/notifications/subscriptions", {
    method: "POST",
    body: subscription.toJSON(),
  });
  if (!saveResult.ok) {
    return { ok: false, reason: "error", message: saveResult.message };
  }

  return { ok: true };
}
