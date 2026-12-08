# Platform Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

브라우저와 외부 SDK 호출은 작은 adapter로 감싼다.

```ts
export function getShareUrl(): string {
  return window.location.href
}
```

feature는 이 adapter만 호출한다.
