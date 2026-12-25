---
description: Read when you wonder why a new Next.js project has components/, server/, schemas/ and lib/ instead of features/, platform/ and shared/, why there is no index.ts, why both lint and server-only guard the server code, or want to change that structure.
---
# 0040 Next.js 새 프로젝트는 화면과 서버를 폴더로 나누고 파일 이름으로 역할을 말한다

- 날짜: 2026-12-25
- Status: accepted by hyeonjun
- 기능: `product/features/stack-structure/` (TASKS.md T-150)

## 맥락

Next.js 틀은 React + Vite의 층(`features`, `platform`, `shared`)을 그대로 옮긴 것이라 서버 코드의 자리가 없었다. 서버 코드가 생기면 `app/api`와 `features`로 흩어지고, 파일 이름으로는 역할을 알 수 없었다. Next.js는 폴더를 어떻게 나눌지 정하지 않는다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 지금처럼 `features`, `platform`, `shared` | React + Vite와 같음 | 서버 코드의 자리가 없고 화면과 서버가 섞임 |
| 화면은 `components/<기능>`, 서버는 `server/<기능>` | 화면과 서버가 폴더로 갈리고, `-actions`, `-service`, `-repository`가 역할을 말함 | 한 기능이 두 폴더에 있음. 같은 이름으로 찾음 |

## 결정

- 새 Next.js 프로젝트는 `app`, `components`, `server`, `schemas`, `lib`로 만든다. 화면만 만들 때도 같다. 구조가 하나이므로 묻지 않고 보여 준다.
- 모든 요청은 서비스를 거쳐 레포지토리로 간다. `route.ts`는 우리 화면과 외부를 가리지 않는 컨트롤러이고, 우리 화면의 등록, 수정, 삭제는 액션을 기본으로 한다. 이것은 Next.js 규칙이 아니라 우리 관례다.
- 검사(lint)와 `server-only`를 함께 쓴다. `server-only`는 브라우저에서 도는 코드만 막으므로, `'use client'`가 없는 화면이 서비스를 가져오는 것은 검사가 막는다.
- 여러 파일을 다시 내보내는 `index.ts`를 두지 않는다. 서비스와 액션을 함께 내보내면 화면이 액션만 써도 빌드가 실패한다.
- React + Vite는 `platform`의 이름만 `integrations`로 바꾼다.

## 결과

- 이미 있는 프로젝트는 폴더, 이름, 검사, 참고 문서가 그대로다. 그래서 스킬은 한 구조의 자리를 적지 않고 "그 스택의 참고 문서가 말하는 파일"이라고 적는다.
- 이 구조로 만든 프로젝트는 계속 이 구조를 쓴다. 나중에 바꾸면 두 구조를 함께 돌봐야 한다.
- 두 기능을 한꺼번에 저장하는 방법은 DB 도구를 정할 때 함께 정한다.
