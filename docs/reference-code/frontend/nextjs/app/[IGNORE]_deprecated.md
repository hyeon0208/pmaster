# App Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

In a project with `cacheComponents` on, do not set caching and dynamic rendering with route segment config. Keep per-request data outside `use cache`, and wrap only the parts to cache in `'use cache'` and `cacheLife`.

```tsx
export const dynamic = 'force-dynamic'
export const revalidate = 3600
```

Source: https://nextjs.org/docs/app/guides/migrating-to-cache-components
