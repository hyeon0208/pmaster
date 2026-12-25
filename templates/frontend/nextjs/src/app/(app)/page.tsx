import { connection } from 'next/server'
import { Suspense } from 'react'
import { HealthStatus } from '@/components/health/health-status'
import type { Health } from '@/schemas/health-schema'
import { getHealth } from '@/server/health/health-service'

export default function Home() {
  return (
    <main aria-label="application">
      <h1>app</h1>
      <Suspense fallback={<p>API 상태 확인 중…</p>}>
        <CurrentHealth />
      </Suspense>
    </main>
  )
}

// Async Server Components cannot be unit tested with Vitest (Next.js testing guide), so this stays a thin loader.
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
