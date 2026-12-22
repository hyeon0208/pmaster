# Platform Ignore
<!-- updated: 2026-12-08 -->

Do not use `window` or `document` directly in a Server Component. It fails during server rendering.

```tsx
export default function Page() {
  return <p>{window.location.href}</p>
}
```

Source: https://nextjs.org/docs/app/getting-started/server-and-client-components
