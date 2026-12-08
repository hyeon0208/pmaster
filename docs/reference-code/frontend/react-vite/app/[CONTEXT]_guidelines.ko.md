# App Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

`app`은 실행, Provider, Router와 전역 오류 경계만 둔다.

```tsx
export function App() {
  return <AppProviders><AppRouter /></AppProviders>
}
```

페이지와 feature의 제품 로직을 이 계층에 넣지 않는다.
