import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Dev server: /api goes to the backend (VITE_API_PROXY in compose.override.yaml, localhost otherwise).
  server: { proxy: { '/api': loadEnv(mode, '.', 'VITE_').VITE_API_PROXY ?? 'http://localhost:8080' } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Playwright specs run with `npx playwright test`, not vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
}))
