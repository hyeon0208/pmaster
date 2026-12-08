# App Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

전역 모듈 변수에 사용자 상태를 저장하지 않는다.

```ts
export let currentUser: User | null = null
```

필요한 상태는 Provider 또는 선택된 서버 상태 경계에 둔다.
