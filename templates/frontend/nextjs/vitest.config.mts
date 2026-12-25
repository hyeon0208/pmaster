import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    // Next.js resolves these two by itself. Tests have no such build step, so they get its empty modules.
    alias: {
      'server-only': 'next/dist/compiled/server-only/empty.js',
      'client-only': 'next/dist/compiled/client-only/index.js',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
