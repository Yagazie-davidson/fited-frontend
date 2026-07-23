import { describe, expect, test } from "vitest";
import { renderHook } from "@testing-library/react";
import { useHasMounted } from "./use-has-mounted";

// renderHook always executes on the client, so this only exercises the
// post-mount `true` branch — the same coverage the original inline
// implementation in lib/pwa-gate.ts had (verified only indirectly, through
// useGateState's "opens after mount" tests).
describe("useHasMounted", () => {
  test("reports true once mounted", () => {
    const { result } = renderHook(() => useHasMounted());
    expect(result.current).toBe(true);
  });
});
