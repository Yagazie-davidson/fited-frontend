// vitest-axe ships type augmentation only for the legacy `Vi` global
// namespace (pre-vitest-1.0); this wires its matchers into vitest 4's
// module-augmentation contract instead. Registered at runtime in
// vitest.setup.ts via expect.extend.
import type { AxeMatchers } from "vitest-axe/matchers";

declare module "vitest" {
  interface Matchers<T = unknown> extends AxeMatchers {}
}
