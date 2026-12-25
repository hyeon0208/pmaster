# App Context
<!-- updated: 2026-12-25 -->

`src/app` holds only the ways in: route files (`layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`) and `api/…/route.ts`. Rules live in `server`, and what the person sees in `components`.

A page reads through the service and passes plain data to a component. Keep the page itself synchronous so it stays in the static shell, and put the read in a small async component in the same file, inside `<Suspense>`. That part cannot be unit tested with Vitest, so it only loads and passes on. Test the component and the service.

```tsx
import { connection } from 'next/server'
import { Suspense } from 'react'
import { HealthStatus } from '@/components/health/health-status'
import type { Health } from '@/schemas/health-schema'
import { getHealth } from '@/server/health/health-service'

export default function Home() {
  return (
    <main aria-label="application">
      <h1>app</h1>
      <Suspense fallback={<p>Checking API status…</p>}>
        <CurrentHealth />
      </Suspense>
    </main>
  )
}

async function CurrentHealth() {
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

A `route.ts` is a controller: it checks its input, calls the service and turns the result into a response. An example is in `../server/[CONTEXT]_guidelines.md`.

Sources: https://nextjs.org/docs/app/getting-started/caching (Streaming uncached data), https://nextjs.org/docs/app/getting-started/layouts-and-pages, https://nextjs.org/docs/app/guides/testing/vitest
