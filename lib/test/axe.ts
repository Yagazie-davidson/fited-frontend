import { expect } from "vitest";
import { axe } from "vitest-axe";

// jsdom computes no layout, so color-contrast can't run here — Lighthouse's
// a11y pass (npm run lighthouse) owns contrast. Everything else axe can see
// in a detached DOM, this sees.
export async function expectNoAxeViolations(container: HTMLElement): Promise<void> {
  const results = await axe(container, { rules: { "color-contrast": { enabled: false } } });
  expect(results).toHaveNoViolations();
}
