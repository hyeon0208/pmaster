# Platform Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

Server Component에서 `window`·`document`를 직접 쓰지 않는다. 서버 렌더링에서 실패한다.

```tsx
export default function Page() {
  return <p>{window.location.href}</p>
}
```

출처: https://nextjs.org/docs/app/getting-started/server-and-client-components
