# Platform Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

feature에서 외부 SDK를 직접 호출하지 않는다.

```ts
window.navigator.share({ url })
```

platform adapter가 지원 여부와 실패를 한 곳에서 처리한다.
