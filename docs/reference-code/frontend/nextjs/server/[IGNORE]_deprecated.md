# Server Ignore
<!-- updated: 2026-12-25 -->

Do not trust the caller for who they are or what they own, and do not send the stored record back.

```ts
'use server'

export async function updateProfile(userId: string, input: Profile) {
  return saveProfile(userId, input)
}
```

Do not read the app's own Route Handler from a Server Component. Call the server-only module it uses.

```tsx
export default async function Orders() {
  const orders = await fetch('https://shop.example/api/orders').then((r) => r.json())
  return <OrderList orders={orders} />
}
```

Do not put the `NEXT_PUBLIC_` prefix on a server-only API address or secret. It ends up in the browser bundle.

```ts
const baseUrl = process.env.NEXT_PUBLIC_API_SECRET_URL
```

Sources: https://nextjs.org/docs/app/guides/data-security, https://nextjs.org/docs/app/guides/backend-for-frontend, https://nextjs.org/docs/app/guides/environment-variables
