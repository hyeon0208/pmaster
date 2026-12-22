# Shared Ignore
<!-- updated: 2026-12-08 -->

Do not put the `NEXT_PUBLIC_` prefix on a server-only API address or secret. It ends up in the browser bundle.

```ts
const baseUrl = process.env.NEXT_PUBLIC_API_SECRET_URL
```

Source: https://nextjs.org/docs/app/guides/environment-variables
