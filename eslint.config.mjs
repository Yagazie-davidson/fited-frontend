import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    // Ambient .d.ts files legitimately declare empty interfaces to hook into
    // TS module augmentation (e.g. vitest-axe.d.ts merging custom matchers
    // into vitest's `Matchers` interface) — that's not the "empty object
    // type" footgun this rule exists to catch.
    files: ["**/*.d.ts"],
    rules: {
      "@typescript-eslint/no-empty-object-type": ["error", { allowInterfaces: "with-single-extends" }],
    },
  },
]);

export default eslintConfig;
