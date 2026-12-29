import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'

// scripts/verify names a folder here to read which tests failed.
const { PMX_TEST_REPORTS: reports, GITHUB_ACTIONS: github } = loadEnv('test', '.', ['PMX_', 'GITHUB_ACTIONS'])

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Dev server: /api goes to the backend (VITE_API_PROXY in compose.override.yaml, localhost otherwise).
  server: { proxy: { '/api': loadEnv(mode, '.', 'VITE_').VITE_API_PROXY ?? 'http://localhost:8080' } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    ...(reports && {
      // A list replaces vitest's own reporters, so they are named too.
      reporters: ['default', ...(github === 'true' ? ['github-actions'] : []), 'junit'],
      outputFile: { junit: `${reports}/vitest-${Date.now()}.xml` },
    }),
    // Playwright specs run with `npx playwright test`, not vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
}))
