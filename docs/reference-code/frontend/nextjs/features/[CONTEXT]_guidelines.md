# Features Context
<!-- updated: 2026-12-24 -->

A feature lives in `src/features/<name>/` and exports only through `index.ts` (the same rule as react-vite; lint enforces it). A feature holds its API functions (`api.ts`), display components, and an async Server Component that loads the data.

An async Server Component cannot be unit tested with Vitest, so keep it a thin loader that fetches data and passes it to a synchronous display component. Write tests for the display component and the API functions.

```tsx
import { connection } from 'next/server'
import { getHealth, type Health } from './api'
import { HealthStatus } from './HealthStatus'

export async function HealthSection() {
  // Defers the call to request time so next build does not need a running API.
  await connection()
  let health: Health | null = null
  try {
    health = await getHealth()
  } catch {
    health = null
  }
  return <HealthStatus health={health} />
}
```

Send changes through Server Actions. What each action must check, return and refresh is in `../server/[CONTEXT]_guidelines.md`.

Sources: https://nextjs.org/docs/app/guides/testing/vitest, https://nextjs.org/docs/app/getting-started/mutating-data, vercel/next-learn dashboard
