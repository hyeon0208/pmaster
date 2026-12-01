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
