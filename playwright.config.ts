import { defineConfig, devices } from "@playwright/test";

// Browser checks for the static demo. `npm run build:demo` first (with BASE_PATH=/whiteboard), then
// `npm run test:e2e`. CI does both in the demo job.
const base = process.env.BASE_PATH ?? "/whiteboard";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:3001${base}/`,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", testIgnore: /screenshots|mobile/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // A small Android phone in Chromium (CI installs only Chromium): page width and tap targets.
    {
      name: "mobile",
      testMatch: /mobile\.spec/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    },
    // `npm run screenshots`: the README's pictures and GIF, written to docs/.
    { name: "screenshots", testMatch: /screenshots/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 760 } } },
  ],
  webServer: {
    command: "node scripts/serve-demo.mjs",
    url: `http://127.0.0.1:3001${base}/`,
    env: { BASE_PATH: base },
    reuseExistingServer: !process.env.CI,
  },
});
