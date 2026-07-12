import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Tests import `afterEach`/`describe`/`test` explicitly from "vitest" rather
// than using globals, so @testing-library/react's usual auto-cleanup (which
// relies on detecting a global `afterEach`) never registers on its own —
// without this, each `render()` call across a file's tests piles onto the
// same document body instead of getting torn down between tests.
afterEach(() => {
  cleanup();
});
