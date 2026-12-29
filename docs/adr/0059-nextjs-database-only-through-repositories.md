---
description: Read when you wonder why in a new Next.js project only repositories and server/auth may import server/db, why a service may not open a transaction itself, why an action may import only what route.ts may, or want to loosen either.
---
# 0059 Next.js의 데이터베이스는 레포지토리와 server/auth만 가져오고, 액션은 route.ts와 같은 규칙을 받는다

- 날짜: 2026-12-29
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/actions-through-service/` (TASKS.md T-152). 구조는 `0040`

## 맥락

`0040`은 모든 요청이 서비스를 거쳐 레포지토리로 간다고 정했다. 검사는 `app`에만 이것을 지키게 했고, `server` 안에 있는 액션은 `server/db`를 바로 가져와도 통과했다. 액션은 `route.ts`처럼 밖에서 부를 수 있고, 권한은 서비스가 확인한다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 액션만 `server/db`를 못 가져옴 | 가장 작음 | 이름에 역할이 없는 파일을 거치는 길이 남음 |
| 레포지토리, 서비스, `server/auth`가 가져옴 | 서비스가 트랜잭션을 열 수 있음 | 서비스가 레포지토리 없이 질의해도 통과함 |
| 레포지토리와 `server/auth`만 가져옴 | 구조와 검사가 같음 | 두 기능을 한꺼번에 저장하는 길을 따로 정해야 함 |

## 결정

- `server/db`는 레포지토리와 `server/auth`, `server/db` 자신만 가져온다. 타입만 가져오는 것도 같다. 액션과 서비스는 `server/auth`나 `server/db` 안에 있어도 가져오지 못한다. `server/db` 안의 파일은 이름이 `-service`나 `-actions`로 끝나도 데이터베이스로 본다.
- `server/auth`를 폴더째 두는 까닭은 인증 라이브러리가 설정 파일에서 데이터베이스 연결을 받기 때문이다. 어느 파일인지는 라이브러리를 정해야 안다.
- 액션은 `server`에서 서비스, 다른 액션, `server/auth`(레포지토리는 빼고)만 가져온다. 결제사 같은 외부 서버를 부르는 일도 서비스를 거친다.

## 결과

- 검사는 가져오기만 본다. 서비스가 권한을 확인하는지, `server/auth`의 파일이 무엇을 내보내는지는 검토에서 본다.
- 데이터베이스 도구를 정할 때 서비스가 트랜잭션을 열어야 하면, 서비스 전체에 `server/db`를 열지 않고 그 일만 하는 파일 하나를 연다.
- 이미 있는 프로젝트의 검사와 참고 문서는 바뀌지 않는다.
