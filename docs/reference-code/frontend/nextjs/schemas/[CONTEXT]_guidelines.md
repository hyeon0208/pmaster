# Schemas Context
<!-- updated: 2026-12-25 -->

`src/schemas` holds input rules and types that screens and the server share, one file per feature. `app`, `components` and `server` import them; a schema imports only from `lib` and other schemas.

A schema checks the shape of a value, never permission: that is the service's job. A screen may use it for a quick message, and the server checks again with the same function.

```ts
export type OrderRename = { orderId: string; title: string }

export function parseOrderRename(input: { orderId: unknown; title: unknown }): OrderRename | null {
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (typeof input.orderId !== 'string' || !title || title.length > 100) return null
  return { orderId: input.orderId, title }
}
```

`src/schemas/api-schema.d.ts` is generated from `backend/openapi.json` (`npm run check:api` checks it), so do not edit it. Give the types that screens need a name in the feature's own file.

```ts
import type { components } from './api-schema'

export type Health = components['schemas']['HealthResponse']
```

Source: https://openapi-ts.dev
