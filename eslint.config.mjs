import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

/** @type {import("eslint").Linter.Config[]} */
const config = [
  {
    ignores: [
      "coverage/**",
      ".next-e2e/**",
      "test-results/**",
      "playwright-report/**",
      "blob-report/**",
    ],
  },
  ...require("eslint-config-next/core-web-vitals"),
  ...require("eslint-config-next/typescript"),
];

export default config;
