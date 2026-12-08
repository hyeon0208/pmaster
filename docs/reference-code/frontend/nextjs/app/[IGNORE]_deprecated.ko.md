# App Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

`cacheComponents`를 켠 프로젝트에서 route segment config로 캐시·동적 렌더링을 정하지 않는다. 요청마다 도는 데이터는 `use cache` 밖에 두고, 캐시할 부분만 `'use cache'`와 `cacheLife`로 감싼다.

```tsx
export const dynamic = 'force-dynamic'
export const revalidate = 3600
```

출처: https://nextjs.org/docs/app/guides/migrating-to-cache-components
