---
description: Read when you wonder why the folder structure is in "apps", why a project has the guides of one structure only, or how pmaster keeps the layered guides and code without a second copy.
---
# 0058 새 프로젝트는 고른 폴더 구조의 지침과 검사만 받는다

- 날짜: 2026-12-29
- Status: 구조 셋, 규모별 추천, 구조마다 지침과 검사를 따로 두는 것은 사용자 결정(2026-12-23). 방법은 accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/readable-code/` (TASKS.md T-103)

## 맥락

Spring Boot 서버의 폴더 구조가 하나뿐이었고, 파일이 어느 폴더에 있어야 하는지 보는 검사가 없었다. 역할별(`layered`)을 더하면 AI가 두 구조를 섞을 수 있다. 기획은 값을 `stack.structure`에 두기로 했지만, 그 뒤 새 프로젝트의 설정이 `apps`로 바뀌었다(0048).

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 값의 자리 | `apps`의 서버 앱에 `structure` | `stack.structure`: `apps`와 함께 쓸 수 없음. 설정 맨 위: 어느 앱의 것인지 모름 |
| 프로젝트에 넣는 지침 | 고른 구조의 것만 | 모두 넣고 값으로 골라 읽기: 한꺼번에 읽으면 섞임 |
| pmaster 안의 원본 | 공통 규칙은 한 벌, 자리를 말하는 문장만 표로 바꿈. 구조를 설명하는 지침은 역할별 것을 통째로 씀 | 전부 두 벌: 트랜잭션이나 비밀값 규칙을 한쪽만 고치기 쉬움. 전부 표로: 구조 지침을 저장소에서 읽을 수 없음 |
| 검사가 보는 것 | 폴더의 모양, 컨트롤러·서비스·엔티티·저장소의 자리, `package` | 모양만: `domain/`에 둔 컨트롤러가 통과함. import 방향까지: 핵심과 연결 분리(T-104)의 몫 |
| 값이 없을 때 | 새 프로젝트는 `feature-layered`를 적음. 있던 프로젝트는 그대로 | 업데이트가 채움: 고르지 않은 것을 고른 것처럼 적게 됨 |

## 결정

- `scripts/lib/install/structure.mjs`의 표가 파일의 자리, 정확한 package 이름, 지침의 문장을 바꾼다. 문장이 원본에 정확히 한 번 없거나 두 파일이 같은 자리에 오면 만들기가 실패한다. 낱말만 바꾸지 않는다: `api`나 `application`은 `/api/v1`, `application.yml`에도 있다.
- 역할은 이름이 아니라 애너테이션과 부모 인터페이스로 가린다. 자리는 시작 클래스의 폴더에서 센다.
- `support/`는 폴더 모양이 자유롭지만 네 역할은 둘 수 없다. 비워 두면 구조를 피하는 자리가 된다.

## 결과

- 값은 만들 때 고른 것의 기록이다. 나중에 바꿔도 코드, 지침, 검사는 그대로다.
- 한 프로젝트의 두 Spring 서버가 서로 다른 구조를 쓰는 것은 지원하지 않는다: 지침이 한 자리에 하나다.
- 있던 프로젝트에는 폴더 검사가 가지 않는다. 업데이트가 서버 코드와 `docs/reference-code/`를 건드리지 않기 때문이다.
- 공통 지침에서 폴더를 말하는 문장을 고치면 표도 고쳐야 한다. 빠뜨리면 `scripts/test/readable-code.test.mjs`가 실패한다.
- 핵심과 연결 분리는 설명 자체가 다르므로 이 표에 맞추지 말고 따로 판단한다.
