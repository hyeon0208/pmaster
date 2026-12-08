# Platform Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

브라우저 API와 외부 SDK는 작은 adapter로 감싸고 feature는 adapter만 호출한다(react-vite와 같음). 브라우저 API를 쓰는 adapter는 Client Component(`'use client'`)에서만 부른다.

```ts
export function getShareUrl(): string {
  return window.location.href
}
```

출처: https://nextjs.org/docs/app/getting-started/server-and-client-components
