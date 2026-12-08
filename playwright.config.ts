import { defineConfig, devices } from "@playwright/test";

const fixturePort = process.env.FIXTURE_API_PORT ?? "8099";
const fixtureOrigin = `http://127.0.0.1:${fixturePort}`;
const appOrigin = "http://127.0.0.1:3100";
const externalOrigin = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = externalOrigin ?? appOrigin;

const sharedServer = {
  reuseExistingServer: !process.env.CI,
  timeout: 180_000,
};

/**
 * Browser suite for talktoben.ai and later frontends.
 * Set PLAYWRIGHT_BASE_URL to run the visitor specs against another frontend.
 * Next.js still starts on port 3100 so the layout and appearance specs can compare both pages.
 * Set ANGULAR_APP_DIR to start that app after the fixture is up. Otherwise the other app
 * must already be running and calling the fixture API.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: /accessibility\.axe\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // CI runs this project with continue-on-error (report-only).
      name: "a11y",
      testMatch: /accessibility\.axe\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      ...sharedServer,
      command: "node e2e/fixture-api.mjs",
      url: `${fixtureOrigin}/health`,
      env: { FIXTURE_API_PORT: fixturePort },
    },
    {
      ...sharedServer,
      command: "pnpm exec next dev --hostname 127.0.0.1 --port 3100",
      url: appOrigin,
      env: {
        NEXT_PUBLIC_API_BASE_URL: fixtureOrigin,
        NEXT_DIST_DIR: ".next-e2e",
      },
    },
    ...(process.env.ANGULAR_APP_DIR
      ? [
          {
            ...sharedServer,
            command: "node e2e/serve-angular.mjs",
            url: externalOrigin ?? "http://127.0.0.1:4200",
            env: {
              ANGULAR_APP_DIR: process.env.ANGULAR_APP_DIR,
              FIXTURE_API_PORT: fixturePort,
            },
          },
        ]
      : []),
  ],
});
