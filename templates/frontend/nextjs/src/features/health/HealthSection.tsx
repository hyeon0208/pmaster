import { connection } from 'next/server'
import { getHealth, type Health } from './api'
import { HealthStatus } from './HealthStatus'

// Async Server Components cannot be unit tested with Vitest (Next.js testing guide), so this stays a thin loader.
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
