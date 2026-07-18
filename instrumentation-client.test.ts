import { beforeEach, expect, test, vi } from "vitest";

vi.mock("@sentry/nextjs", () => ({ init: vi.fn(), captureRouterTransitionStart: vi.fn() }));
import * as Sentry from "@sentry/nextjs";

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
});

test("does not init (or load the SDK) without a DSN", async () => {
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  const mod = await import("./instrumentation-client");
  // Router-transition forwarding must also stay inert without a DSN.
  mod.onRouterTransitionStart("/wardrobe", "push");
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(Sentry.init).not.toHaveBeenCalled();
  expect(Sentry.captureRouterTransitionStart).not.toHaveBeenCalled();
});

test("inits lazily when a DSN is set", async () => {
  process.env.NEXT_PUBLIC_SENTRY_DSN = "https://x@sentry.example/2";
  await import("./instrumentation-client");
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  await vi.waitFor(() => expect(Sentry.init).toHaveBeenCalledOnce());
});
