# Next.js Stack Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

- 기준 버전: Next.js 16.4, React 19.3 (확인 2026-12-01, 출처 https://nextjs.org/docs/app/guides/ai-agents, https://www.npmjs.com/package/next)

**실험적 스택.** 사용자가 실제 프로젝트 하나에 써 보기 전까지 공개 v1 정식 지원 범위에 넣지 않는다. 첫 버전은 프론트 전용이며 Spring(나중에 NestJS) API를 부른다. 골격은 `templates/frontend/nextjs/`다.

`scripts/verify`가 `package.json`의 `next`·`react` 선언 버전을 위 기준 버전과 major.minor로 비교한다. 버전을 올리면 아래 가이드가 새 버전에서도 맞는지 확인하고 기준 버전 줄을 고친다.

층: `app -> features -> platform -> shared`. react-vite 레퍼런스와 폴더·이름 규칙·API 경계를 맞추고, `src/app`의 라우트 파일이 react-vite의 `pages` 층을 맡는다(`src/pages`는 Pages Router 예약 이름).

Next.js API는 기억이 아니라 설치된 버전의 문서(`node_modules/next/dist/docs/`, 16.2부터 포함)를 먼저 확인한다. `next dev`가 `AGENTS.md`에 관리 블록을 다시 쓰므로 그 블록은 지우지 않는다.

주석은 왜 그렇게 했는지(외부 제약, 버그 회피 이유)만 쓴다. 무엇을 하는지 설명하는 주석은 쓰지 않는다(리뷰 규칙). TODO·FIXME는 lint가 막는다.

## 출처 (승인 2026-12-01, 쓰면서 고친다)
| 출처 | 쓰는 범위 |
|---|---|
| Next.js 공식 문서 https://nextjs.org/docs/app, 설치본 `node_modules/next/dist/docs/` | App Router, Server Component, Server Action, 캐시, 테스트. 다른 출처와 다르면 이것을 따른다 |
| vercel/next.js `examples/with-vitest` | Vitest 설정 |
| vercel/next-app-router-playground | 레이아웃, 로딩·오류 경계 |
| vercel/next-learn (dashboard) | Server Component 데이터 조회, Server Action |
| alan2207/bulletproof-react `apps/nextjs-app` | 폴더 구조·feature 경계만(Next 14라 API는 따르지 않음) |
| ixartz/Next-js-Boilerplate | 도구 설정(eslint flat config, vitest) 참고만 |
