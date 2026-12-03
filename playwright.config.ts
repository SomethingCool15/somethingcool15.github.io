import { defineConfig, devices } from "@playwright/test";

// Most specs run against the static export (npm run build → out/), served locally.
// dev.*.spec.ts runs against `next dev`, which is the only build that reports hydration mismatches.
// *.unit.spec.ts are plain unit tests (no browser, no server).
const PROD = "http://localhost:4321";
const DEV = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: 0, // zero tolerance: a flaky test is a bug
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { trace: "off" },
  webServer: [
    { command: "npx serve out -l 4321 --no-clipboard", url: PROD, reuseExistingServer: !process.env.CI },
    { command: "npx next dev -p 3100", url: DEV, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
  projects: [
    { name: "unit", testMatch: /\.unit\.spec\.ts/ },
    { name: "desktop", testIgnore: [/dev\..*\.spec\.ts/, /\.unit\.spec\.ts/], use: { ...devices["Desktop Chrome"], baseURL: PROD } },
    { name: "mobile", testIgnore: [/dev\..*\.spec\.ts/, /\.unit\.spec\.ts/], use: { ...devices["Pixel 7"], baseURL: PROD } },
    { name: "dev", testMatch: /dev\..*\.spec\.ts/, use: { ...devices["Desktop Chrome"], baseURL: DEV } },
  ],
});
