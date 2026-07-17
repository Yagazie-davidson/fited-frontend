import { beforeEach, expect, test, vi } from "vitest";

vi.mock("@sentry/nextjs", () => ({ init: vi.fn(), captureRouterTransitionStart: vi.fn() }));
import * as Sentry from "@sentry/nextjs";

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
});

test("does not init without a DSN", async () => {
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  await import("./instrumentation-client");
  expect(Sentry.init).not.toHaveBeenCalled();
});

test("inits when a DSN is set", async () => {
  process.env.NEXT_PUBLIC_SENTRY_DSN = "https://x@sentry.example/2";
  await import("./instrumentation-client");
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  expect(Sentry.init).toHaveBeenCalledOnce();
});
