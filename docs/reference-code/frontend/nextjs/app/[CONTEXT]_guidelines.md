# App Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

`src/app` holds only route files (`layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`). Route files assemble features; data fetching and display live in features.

Wrap the parts that need fresh data on each request in `<Suspense>` to separate them from the static shell (with `cacheComponents`). Keep the page itself synchronous so it stays in the static shell.

```tsx
import { Suspense } from 'react'
import { HealthSection } from '../features/health'

export default function Home() {
  return (
    <main aria-label="application">
      <h1>app</h1>
      <Suspense fallback={<p>Checking API status…</p>}>
        <HealthSection />
      </Suspense>
    </main>
  )
}
```

Sources: https://nextjs.org/docs/app/getting-started/caching (Streaming uncached data), https://nextjs.org/docs/app/getting-started/layouts-and-pages
