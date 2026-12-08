# React·Vite Stack Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

- 기준 버전: React 19.2, Vite 8.2 (확인 2026-12-01, 출처 https://react.dev/versions, https://vite.dev/releases)

이 폴더는 React·Vite·TypeScript 프론트엔드의 레퍼런스다. `scripts/verify`가 `frontend/package.json`의 선언 버전(react, vite)을 위 기준 버전과 major.minor로 비교한다. 버전을 올리면 아래 가이드가 새 버전에서도 맞는지 확인하고 기준 버전 줄을 고친다.

층: `app -> pages -> features -> platform -> shared`. 하위 가이드가 층마다 하나씩 있다.

주석은 왜 그렇게 했는지(외부 제약, 버그 회피 이유)만 쓴다. 무엇을 하는지 설명하는 주석은 쓰지 않는다(리뷰 규칙). TODO·FIXME는 lint가 막는다.
