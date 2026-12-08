# Pages Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

페이지에서 API 세부사항을 직접 처리하지 않는다.

```tsx
fetch('/api/v1/profile').then((response) => response.json())
```

feature의 공개 진입점과 공통 API 경계를 사용한다.
