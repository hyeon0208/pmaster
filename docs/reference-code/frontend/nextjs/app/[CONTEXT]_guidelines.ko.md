# App Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

`src/app`에는 라우트 파일(`layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`)만 둔다. 라우트 파일은 feature를 조립하고, 데이터 조회와 표시는 feature에 둔다.

요청마다 새 데이터가 필요한 부분은 `<Suspense>`로 감싸 정적 셸과 나눈다(`cacheComponents` 사용). page 자체는 동기로 두어 정적 셸에 남긴다.

```tsx
import { Suspense } from 'react'
import { HealthSection } from '../features/health'

export default function Home() {
  return (
    <main aria-label="application">
      <h1>app</h1>
      <Suspense fallback={<p>API 상태 확인 중…</p>}>
        <HealthSection />
      </Suspense>
    </main>
  )
}
```

출처: https://nextjs.org/docs/app/getting-started/caching (Streaming uncached data), https://nextjs.org/docs/app/getting-started/layouts-and-pages
