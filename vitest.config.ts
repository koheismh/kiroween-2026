import { defineConfig } from "vitest/config";

// Collected locations: existing core and rule-pack tests, plus the web, build, guard and RC tests.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  test: {
    include: [
      "packages/*/src/**/*.test.ts",
      "apps/*/rules/**/*.test.ts",
      "apps/*/web/**/*.test.{ts,tsx}",
      "site/**/*.test.{ts,tsx}",
      "scripts/**/*.test.ts",
      "tests/rc/**/*.test.ts",
    ],
    exclude: ["**/node_modules/**", "**/dist/**", "**/dist-dev/**"],
  },
});
