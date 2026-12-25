# Server Context
<!-- updated: 2026-12-25 -->

The server code of a Next.js app: Route Handlers, Server Actions, the proxy and the modules they call. The examples use the folders of a new project, which the first guide explains; a connected app keeps its own layout and takes only the rules. Handlers and actions can both be called without going through the screen, so each one checks its input, and the module they call checks permission.

This guide names no database library. Use the one the project has chosen.

## Route Handlers

- On every call, check who is calling and that this person has permission for this record, in the server-only module the handler calls. Do not leave it to the proxy alone.
- Treat the body, the query and the `[param]` folders as untrusted: check the content type, the size and the shape before use. A TypeScript type checks nothing at run time.
- Answer an error with a status and a short message. What went wrong inside goes to the server log, never into the answer.
- A Server Component reads data from its source (a server-only module) and does not `fetch` the app's own handler. That call costs an extra round trip and fails while the page is built.

```ts
import { parseOrderRename } from '@/schemas/order-schema'
import { renameOrder } from '@/server/orders/order-service'

const MAX_BYTES = 10_000
const STATUS = { 'signed-out': 401, 'not-found': 404 }

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 })
  // Before the body is read: afterwards a huge one is already in memory.
  const size = Number(request.headers.get('content-length'))
  if (!(size > 0 && size <= MAX_BYTES)) return new Response(null, { status: 413 })

  const { id } = await params
  const body = await request.json().catch(() => null)
  const change = parseOrderRename({ ...body, orderId: id })
  if (!change) return Response.json({ ok: false, reason: 'invalid' }, { status: 400 })
  const result = await renameOrder(change)
  return Response.json(result, { status: result.ok ? 200 : STATUS[result.reason] })
}
```

Sources: https://nextjs.org/docs/app/guides/backend-for-frontend, https://nextjs.org/docs/app/api-reference/file-conventions/route

## Server Actions

A change from a screen can come in through a Server Action (an async function in a `'use server'` file) or a Route Handler. Next.js allows both, and an app keeps the way it already uses.

- In every action check the input, and make sure on every call that the person is signed in and allowed to change this record (being signed in is not enough). Hiding the form is not a check.
- Return only what the screen shows, not the stored record: the return value goes to the browser.
- Keep the action thin and let a server-only module check permission, so a handler for the same change cannot forget it.
- Then refresh what changed: `updateTag` when the person must see their own change at once, `revalidateTag` with a profile when a short delay is fine, `revalidatePath` for one route.

```ts
'use server'

import 'server-only'

import { revalidatePath } from 'next/cache'
import { parseNewOrder } from '@/schemas/order-schema'
import { placeOrder } from '@/server/orders/order-service'

export async function placeOrderAction(input: unknown) {
  const order = parseNewOrder(input)
  if (!order) return { ok: false, reason: 'invalid' }
  const result = await placeOrder(order)
  if (result.ok) revalidatePath('/orders')
  return result
}
```

Sources: https://nextjs.org/docs/app/guides/data-security, https://nextjs.org/docs/app/guides/server-actions

## Server-only code

- Only `server-only` modules read the database or a secret: they start with `import 'server-only'`, and the build fails when a Client Component imports one.
- These modules check permission and return the few fields the caller needs.
- A value whose name starts with `NEXT_PUBLIC_` is written into the browser bundle. Never put a secret there.

```ts
import 'server-only'

import type { NewOrder, OrderRename } from '@/schemas/order-schema'
import { currentUser } from '@/server/auth/current-user'
import { findOrderById, saveOrder, saveOrderTitle } from '@/server/orders/order-repository'

type Placed = { ok: true; id: string } | { ok: false; reason: 'signed-out' }
type Renamed = { ok: true; title: string } | { ok: false; reason: 'signed-out' | 'not-found' }

export async function placeOrder(order: NewOrder): Promise<Placed> {
  const user = await currentUser()
  if (!user) return { ok: false, reason: 'signed-out' }
  return { ok: true, id: await saveOrder({ itemId: order.itemId, ownerId: user.id }) }
}

export async function renameOrder(change: OrderRename): Promise<Renamed> {
  const user = await currentUser()
  if (!user) return { ok: false, reason: 'signed-out' }
  const order = await findOrderById(change.orderId)
  // One answer for "not yours" and "not there", so a stranger cannot learn which orders exist.
  if (!order || order.ownerId !== user.id) return { ok: false, reason: 'not-found' }
  await saveOrderTitle(order.id, change.title)
  return { ok: true, title: change.title }
}
```

The module that talks to the database only reads and saves; it decides nothing. `db` is the client of the library the project has chosen.

```ts
import 'server-only'

import { db } from '@/server/db/client'

export async function findOrderById(id: string): Promise<{ id: string; ownerId: string; title: string } | null> {
  return db.orders.find(id)
}

export async function saveOrder(order: { itemId: string; ownerId: string }): Promise<string> {
  return db.orders.insert(order)
}

export async function saveOrderTitle(id: string, title: string): Promise<void> {
  await db.orders.update(id, { title })
}
```

Call a separate API server through one server-only client. Its address is a server-only variable, and a failure becomes an `ApiError`.

```ts
import 'server-only'

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

const baseUrl = () => process.env.API_BASE_URL ?? 'http://localhost:8080'

export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`)
  if (!response.ok) throw new ApiError(response.status, `request failed: ${response.status}`)
  return (await response.json()) as T
}
```

Sources: https://nextjs.org/docs/app/guides/data-security, https://nextjs.org/docs/app/guides/environment-variables

## Per-user data and caches

- `use cache` and `use cache: remote` keep one entry for everyone who calls with the same arguments. Do not put one person's data there: read it on each request, or use `use cache: private`, which needs `cacheComponents` in `next.config.ts`.
- That rule is stricter than the official docs, which also allow passing an id read from the session to a cached function. An existing app that does this may stay as it is, when the id never comes from the caller.
- `cookies()` and `headers()` cannot be read inside `use cache`. Read them outside. Arguments and tags are stored as plain text, so never pass a token or personal data.
- Do not cache a handler that checks permission: an answer from the cache is sent without running the check.

Sources: https://nextjs.org/docs/app/api-reference/directives/use-cache-private, https://nextjs.org/docs/app/api-reference/directives/use-cache-remote, https://nextjs.org/docs/app/guides/authentication-with-cache-components, https://nextjs.org/docs/app/getting-started/caching, https://nextjs.org/docs/app/guides/backend-for-frontend
