import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'

// scripts/verify names a folder here to read which tests failed.
const { PMX_TEST_REPORTS: reports } = loadEnv('test', '.', 'PMX_')

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    ...(reports && {
      reporters: [...configDefaults.reporters, 'junit'],
      outputFile: { junit: `${reports}/vitest-${Date.now()}.xml` },
    }),
    // Playwright specs run with `npx playwright test`, not vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
