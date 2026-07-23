import { afterEach, describe, expect, it, vi } from "vitest";
import { connectSessionEvents, SESSION_EVENT_TYPES } from "./session-events";

class FakeEventSource {
  url: string;
  listeners = new Map<string, (e: MessageEvent) => void>();
  closed = false;
  constructor(url: string) {
    this.url = url;
  }
  addEventListener(type: string, cb: (e: MessageEvent) => void) {
    this.listeners.set(type, cb);
  }
  close() {
    this.closed = true;
  }
  emit(type: string, data: unknown) {
    this.listeners.get(type)?.({ data: JSON.stringify(data) } as MessageEvent);
  }
}

let last: FakeEventSource;
vi.stubGlobal(
  "EventSource",
  vi.fn(function (url: string) {
    last = new FakeEventSource(url);
    return last;
  }),
);

afterEach(() => vi.clearAllMocks());

describe("connectSessionEvents", () => {
  it("opens the SSE URL and dispatches parsed named events", () => {
    const onEvent = vi.fn();
    const close = connectSessionEvents("ABC123XYZ", onEvent);
    expect(last.url).toBe("/api/v1/sessions/ABC123XYZ/events");

    last.emit("turn-changed", { turnCursor: 2 });
    expect(onEvent).toHaveBeenCalledWith({ type: "turn-changed", data: { turnCursor: 2 } });

    close();
    expect(last.closed).toBe(true);
  });

  it("subscribes to every known event type incl. snapshot", () => {
    connectSessionEvents("ABC123XYZ", vi.fn());
    for (const t of SESSION_EVENT_TYPES) expect(last.listeners.has(t)).toBe(true);
  });
});
