import { defineConfig, devices } from '@playwright/test'

// scripts/verify names a folder here to read which tests failed.
const reports = process.env.PMX_TEST_REPORTS

// Browser checks for the verify skill (screenshots as evidence). Not part of `npm run check`.
// APP_URL points at a running frontend; without it, Playwright starts `npm run dev` and never reuses a server
// already on the port (it may be another worktree's app).
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  reporter: [['list'], ...(reports ? [['junit', { outputFile: `${reports}/playwright-${process.pid}.xml` }] as const] : [])],
  use: { baseURL: process.env.APP_URL ?? 'http://localhost:5173' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.APP_URL
    ? undefined
    : { command: 'npm run dev -- --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: false },
})
