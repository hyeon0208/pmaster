import 'server-only'

import type { Health } from '@/schemas/health-schema'
import { getJson } from '@/server/integrations/api-client'

export function getHealth(): Promise<Health> {
  return getJson<Health>('/api/v1/health')
}
