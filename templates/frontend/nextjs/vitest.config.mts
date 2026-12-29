import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// scripts/verify names a folder here to read which tests failed.
const reports = process.env.PMX_TEST_REPORTS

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
    ...(reports && {
      // A list replaces vitest's own reporters, so they are named too.
      reporters: ['default', ...(process.env.GITHUB_ACTIONS === 'true' ? ['github-actions'] : []), 'junit'],
      outputFile: { junit: `${reports}/vitest-${Date.now()}.xml` },
    }),
  },
})
