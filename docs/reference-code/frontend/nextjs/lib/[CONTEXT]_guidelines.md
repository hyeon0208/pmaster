# Lib Context
<!-- updated: 2026-12-25 -->

`src/lib` holds small tools that know no feature, such as date formatting. They import nothing from the other folders.

Wrap browser APIs and outside browser SDKs in small adapters in `src/lib/browser/`, and start each with `import 'client-only'`: the build then fails when server code uses one. Call them only from a Client Component (`'use client'`).

```ts
import 'client-only'

export function getShareUrl(): string {
  return window.location.href
}
```

Source: https://nextjs.org/docs/app/getting-started/server-and-client-components
