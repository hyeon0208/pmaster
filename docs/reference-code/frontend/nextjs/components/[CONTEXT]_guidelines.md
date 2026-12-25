# Components Context
<!-- updated: 2026-12-25 -->

The screens of a feature live in `src/components/<feature>/`, and what several features use, such as a button or a dialog, in `src/components/ui/`. A component draws the data it is given: `page.tsx` reads the data and passes it in. Types that a screen and the server share come from `src/schemas`.

```tsx
import type { Health } from '@/schemas/health-schema'

export function HealthStatus({ health }: { health: Health | null }) {
  if (!health) return <p role="alert">Cannot reach the API.</p>
  return <p>API status: {health.status}</p>
}
```

From `src/server` a component imports only `*-actions.ts`, to create, change or delete. When the browser must read data again (search as you type, load more), call the app's own `route.ts`.

```tsx
'use client'

import { placeOrderAction } from '@/server/orders/order-actions'

export function OrderButton({ itemId }: { itemId: string }) {
  return <button type="button" onClick={() => placeOrderAction({ itemId })}>Order</button>
}
```

What each action must check, return and refresh is in `../server/[CONTEXT]_guidelines.md`.

Sources: https://nextjs.org/docs/app/getting-started/server-and-client-components, https://nextjs.org/docs/app/getting-started/mutating-data
