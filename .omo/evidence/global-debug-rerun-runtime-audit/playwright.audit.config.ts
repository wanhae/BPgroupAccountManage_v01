import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: ".",
  timeout: 45_000,
  workers: 1,
  expect: {
    timeout: 10_000
  },
  reporter: [["line"]],
  outputDir: "playwright-output",
  use: {
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"]
  },
  projects: [{ name: "chromium" }]
})
