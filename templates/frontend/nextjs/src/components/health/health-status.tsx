import type { Health } from '@/schemas/health-schema'

export function HealthStatus({ health }: { health: Health | null }) {
  if (!health) return <p role="alert">API에 연결할 수 없습니다.</p>
  return <p>API 상태: {health.status}</p>
}
