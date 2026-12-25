# Schemas Context
<!-- updated: 2026-12-25 -->

`src/schemas` holds input rules and types that screens and the server share, one file per feature. `app`, `components` and `server` import them; a schema imports only from `lib` and other schemas.

A schema checks the shape of a value, never permission: that is the service's job. A screen may use it for a quick message, and the server checks again with the same function.

```ts
export type NewOrder = { itemId: string }
export type OrderRename = { orderId: string; title: string }

// The value comes from outside, so it can be anything, also null.
const text = (input: unknown, field: string): string => {
  const value = (input as Record<string, unknown> | null | undefined)?.[field]
  return typeof value === 'string' ? value.trim() : ''
}

export function parseNewOrder(input: unknown): NewOrder | null {
  const itemId = text(input, 'itemId')
  return itemId ? { itemId } : null
}

export function parseOrderRename(input: unknown): OrderRename | null {
  const orderId = text(input, 'orderId')
  const title = text(input, 'title')
  return orderId && title && title.length <= 100 ? { orderId, title } : null
}
```

`src/schemas/api-schema.d.ts` is generated from `backend/openapi.json` (`npm run check:api` checks it), so do not edit it. Give the types that screens need a name in the feature's own file.

```ts
import type { components } from './api-schema'

export type Health = components['schemas']['HealthResponse']
```

Source: https://openapi-ts.dev
