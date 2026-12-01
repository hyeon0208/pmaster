# Frontend Instructions

## Scope

이 패키지는 Next.js(App Router), TypeScript 프론트엔드다. **실험적 스택**이다: 실제 프로젝트에 써 보기 전까지 공개 v1 정식 지원 범위에 넣지 않는다. 첫 버전은 프론트 전용이며 Spring 등 별도 API를 부른다.

## Required Reading

UI 변경 전 `../product/PRODUCT.md`, `../PLAN.md`, `../TASKS.md`, `../design/<service-slug>.pen`의 관련 화면과 Notes, 그리고 저장소 루트의 `docs/reference-code/frontend/nextjs/**/[CONTEXT]_guidelines.md`를 읽는다. Next.js API는 아래 블록대로 설치된 버전의 문서를 먼저 확인한다.

## Architecture

층은 `app -> features -> platform -> shared`다. `src/app`의 라우트 파일이 react-vite의 pages 층을 맡는다(`src/pages`는 Next.js Pages Router 예약 이름이라 쓰지 않는다). 데이터 조회는 Server Component에서 하고, API 호출과 오류 정규화는 `src/shared/api`에 둔다.

## Enforced Rules

| 규칙 | 강제 수단 | 위치 |
|---|---|---|
| 의존 방향 `app -> features -> platform -> shared`, 다른 feature는 `index.ts`로만 import | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| TODO·FIXME 주석을 남기지 않는다 | `no-warning-comments`, `npm run lint` | `eslint.rules.js` |
| API 타입은 `backend/openapi.json`에서 생성한 것과 같아야 한다 | `npm run check:api` | `src/shared/api/schema.d.ts` |

규칙 테스트는 `eslint-rules.test.ts`가 `eslint-fixtures/`로 확인한다.

## Verification

관련 테스트와 `npm run check`를 실행한다. async Server Component는 Vitest로 테스트하지 않으므로(Next.js 테스트 가이드) 얇은 loader로 두고, 표시 컴포넌트와 API 함수를 테스트한다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
