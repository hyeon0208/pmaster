import { getJson } from '../../shared/api/client'
import type { components } from '../../shared/api/schema'

export type Health = components['schemas']['HealthResponse']

export function getHealth(): Promise<Health> {
  return getJson<Health>('/api/v1/health')
}
