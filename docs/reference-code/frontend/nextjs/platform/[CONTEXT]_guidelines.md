# Platform Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

Wrap browser APIs and outside SDKs in small adapters; features call only the adapters (as in react-vite). Call an adapter that uses browser APIs only from a Client Component (`'use client'`).

```ts
export function getShareUrl(): string {
  return window.location.href
}
```

Source: https://nextjs.org/docs/app/getting-started/server-and-client-components
