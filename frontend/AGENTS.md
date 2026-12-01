# Frontend Instructions

## Scope

이 패키지는 승인된 프론트엔드 프로필의 사용자 인터페이스를 담당한다. 현재 기본 프로필은 React, Vite, TypeScript다.

## Required Reading

UI 변경 전 `../product/PRODUCT.md`, `../PLAN.md`, `../TASKS.md`, `../design/<service-slug>.pen`의 관련 화면과 Notes, 그리고 관련 `../docs/reference-code/frontend/react-vite/**/[CONTEXT]_guidelines.md`를 읽는다.

## Architecture

서버 상태는 선택된 서버 상태 도구로, 화면 내부 선택 상태는 로컬 상태로 관리한다. 전역 상태는 여러 화면에서 실제로 공유될 때만 추가한다. API 호출과 오류 정규화는 공통 API 경계에 둔다.

## Enforced Rules

| 규칙 | 강제 수단 | 위치 |
|---|---|---|
| 의존 방향 `app -> pages -> features -> platform -> shared`, 다른 feature는 `index.ts`로만 import | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| TODO·FIXME 주석을 남기지 않는다 | `no-warning-comments`, `npm run lint` | `eslint.rules.js` |
| API 타입은 `backend/openapi.json`에서 생성한 것과 같아야 한다 | `npm run check:api` | `src/shared/api/schema.d.ts` |

규칙 테스트는 `eslint-rules.test.ts`가 `eslint-fixtures/`로 확인한다.

## Design and Accessibility

Pen의 레이아웃, 상태, 간격, 컴포넌트 구조를 구현 기준으로 사용한다. 임의의 제품 UI, 토큰, 애니메이션을 추가하지 않는다. 터치 대상은 최소 44x44px이고, 선택 상태는 색상만으로 표현하지 않는다. 로딩, 오류, 비활성, 빈 상태를 명시한다.

## Service-specific Extensions

서비스별 플랫폼 SDK, 라우팅, 상태 도구와 API 계약은 `../PLAN.md`를 따른다. 공통 지침을 서비스 특성 때문에 바꿔야 하면 먼저 그 문서에 기록한다.

## Verification

관련 테스트와 `npm run check`를 실행한다.
