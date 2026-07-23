// Pure mapping from a push payload (arbitrary/untrusted JSON) to the arguments
// for showNotification. Kept separate from app/sw.ts so it is unit-testable;
// the service worker itself is only thin event wiring. Content is intentionally
// generic — real notification copy is a later concern.
export interface NotificationContent {
  title: string;
  options: { body: string; icon: string; data: { url: string } };
}

const DEFAULT_TITLE = "Fited";
const DEFAULT_BODY = "You have a new notification.";
const DEFAULT_URL = "/";
const ICON = "/icons/icon-192.png";

function str(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

export function notificationContentFromPush(raw: unknown): NotificationContent {
  const data = (raw && typeof raw === "object" ? raw : {}) as {
    title?: unknown;
    body?: unknown;
    url?: unknown;
  };
  return {
    title: str(data.title, DEFAULT_TITLE),
    options: {
      body: str(data.body, DEFAULT_BODY),
      icon: ICON,
      data: { url: str(data.url, DEFAULT_URL) },
    },
  };
}
