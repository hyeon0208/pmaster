---
description: Read when you wonder why be-feat and fe-feat always read the backend, security and frontend guides in a Next.js app, why there is no setting that picks guides by file path, or want to add one.
---
# 0028 Next.js 앱에서는 지침을 경로로 고르지 않고 모두 읽는다

- 날짜: 2026-12-24
- Status: accepted by hyeonjun
- 기능: `product/features/nextjs-adopt/` (TASKS.md T-065)

## 맥락

Next.js 앱은 화면과 서버 코드가 한 패키지에 있다. 상위 기획은 바꾼 파일의 경로로 서버 기준과 화면 기준 가운데 하나를 고르게 했다(`areas.server`, `areas.screen` 설정). 그 뒤 지침(`docs/experts/`)은 역할과 관점만 남아 하나에 약 550바이트가 됐고, 참고 문서는 어느 쪽이든 Next.js 것 하나다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 경로로 고르는 `areas` 설정 | 작업마다 약 1KB를 덜 읽음 | 프로젝트마다 경로를 적고 고쳐야 하고, 한 파일에 화면과 서버가 섞이면 틀리게 고름 |
| 늘 모두 읽음 | 설정이 없고 빠뜨리지 않음 | 작업마다 약 1KB를 더 읽음 |

## 결정

`stack.frontend`가 `nextjs`면 `fe-feat`가, `stack.backend`가 `nextjs`면 `be-feat`가 백엔드, 보안, 프론트엔드 지침을 늘 읽는다. 설치되지 않은 지침은 건너뛴다. `areas` 설정은 만들지 않는다.

## 결과

- 서버 코드가 Next.js 앱 안에 있다는 것은 답 파일과 설정의 `backend: "nextjs"`가 나타낸다. 새 설정 이름은 없다.
- 지침이 다시 길어지거나 경로로 나눠야 할 다른 까닭이 생기면 그때 새 결정으로 바꾼다.
