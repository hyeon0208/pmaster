# stack-neutral-guidance intent

작업: T-064. 상위 기획은 "pmaster 전문 지침 개편(expert-guides)"(hyeonjun 승인 2026-12-22)이고, 여기서는 그 3번(Kotlin 전용 내용을 옮긴다)과 5번의 스킬 모순 3개만 한다.

## 한 장 요약
- 무엇·누구: Spring이 아닌 백엔드에서 일하는 AI가 Kotlin 지시를 받지 않게 한다. Spring 프로젝트의 규칙은 하나도 없어지지 않는다.
- 성공 기준: `backend/AGENTS.md`의 Spring 규칙이 모두 Spring 참고 문서에 있고, `be-feat`와 `fe-feat`는 도구 이름 없이 스택 문서를 가리키고, 스킬끼리 어긋난 3곳이 상위 규칙과 맞는다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| Spring 규칙의 자리 | `docs/reference-code/backend/spring-boot/` | 상위 기획 3번 |
| 규칙 대조표 | 규칙마다 옮긴 위치와 읽는 시점. [rule-map.md](rule-map.md) | 상위 기획 3번 |
| 검사 명령 | `checks` 설정 → 스택 기본값 → 없으면 사람에게 물음 | 상위 기획 3번 |
| 리팩터링 | 검증을 통과한 뒤 리뷰 단계에서 함 | 상위 기획 5번 |
| 테스트 삭제 | 사람이 승인해야 함 | 상위 기획 5번 |
| 커밋 | `git.autoCommit` 설정을 따름 | 상위 기획 5번 |
| 상위 성공 기준 4번 | 새 Spring 프로젝트의 과제에서 문서를 읽고 맞는 명령을 고르는지 한 번 돌려 progress.md에 적음 | 상위 기획 "성공 기준" |

- AI가 혼자 정한 것: 아래 절. 스택 문서의 `Commands` 절이 가장 크다.
- ⚠ 되돌리기 어려운 결정: 없음.

## 무엇

1. `backend/AGENTS.md`에는 어느 스택에나 맞는 규칙만 남긴다: 범위, 읽을 문서, 로그와 검증 경계, 데이터와 테스트 규칙, 정책 문서. 3KB 이하. 이 파일은 늘 읽히고 참고 문서는 AI가 찾아 읽으므로, 안전에 닿는 규칙(연결 값이 없으면 실패, SQL 로그는 테스트만, 인증·캐시·메시징은 승인 뒤, 저장하는 객체를 API로 내보내지 않음)은 도구 이름 없는 말로 여기에도 둔다.
2. Kotlin·Spring 규칙(패키지, 이름, DTO, 트랜잭션, 검사로 막는 규칙 표, 프로필과 설정, JVM, 테스트 도구)은 Spring 참고 문서로 옮긴다. 참고 문서에 이미 있는 규칙은 다시 쓰지 않는다.
3. 스택마다 첫 참고 문서(spring-boot, react-vite, nextjs)에 `Commands` 절을 둔다: 전체 검사, 테스트 하나 돌리기, API 계약(타입) 다시 만들기. 백엔드가 없는 프로젝트에는 `api:types`가 없다고 적는다.
4. `be-feat`와 `fe-feat`는 순서만 갖는다. 도구와 명령은 스택 문서에서 읽는다. `checks`에 맞는 것이 없거나 명령을 찾지 못하면 사람에게 묻고, 사람이 넣을 `checks` 항목을 준다. `pmx-adopt`가 참고 문서를 쓸 때 `Commands` 절도 쓰게 한다.
5. 스킬 모순 3개:

| 모순 | 지금 | 뒤 |
|---|---|---|
| 리팩터링 시점 | `pmx-run`은 구현 중(red-green-refactor), `pmx-tdd`는 리뷰 단계 | 둘 다 리뷰 단계 |
| 테스트 삭제 | `DEEPENING.md`는 "지운다" | 지우자고 제안하고 사람이 승인 |
| 커밋 | `be-feat`는 "커밋한다" | 이 변경에 함께 넣고, 커밋은 `git.autoCommit`을 따름 |

## 왜

`be-feat`는 스택을 설정에서 읽지만 Kotest와 `./gradlew`가 고정돼 다른 백엔드에는 틀린 지시가 된다. 또 `backend/AGENTS.md`와 참고 문서가 같은 규칙을 두 번 적어 함께 고쳐야 한다. `backend/AGENTS.md`는 Spring 새 프로젝트에만 들어가므로, 이 파일을 나누는 이득은 중복이 없어지는 것이다.

## 이미 있는 프로젝트

- `backend/AGENTS.md`와 참고 문서는 프로젝트 것이라 `/pmx-update`가 바꾸지 않는다. 스킬만 바뀐다.
- 그래서 스킬은 `Commands` 절이 없으면 그 폴더의 `AGENTS.md`에 적힌 명령을 쓴다. 옛 `backend/AGENTS.md`와 `frontend/AGENTS.md`에는 전체 검사 명령이 적혀 있어 묻지 않고 전처럼 돈다. API 계약과 타입을 다시 만드는 명령은 옛 `AGENTS.md`에 없으므로, 실패한 검사의 안내 문장(그 명령이 적혀 있음)을 따르게 한다.
- 손으로 옮기는 방법을 CHANGELOG에 적는다.

## 범위 밖

- 상위 기획의 다른 번호: Next.js 연결(T-065), 루트 지침 줄이기(T-066), 전후 비교 20번.
- 스택마다 예를 든 다른 스킬의 글(`pmx-tdd`, `verify`, `pmx-correct`의 "예: Kotest").
- `frontend/AGENTS.md`의 React 내용. 상위 기획 3번은 백엔드만 말한다.
- 새 백엔드 스택.

## 용어

없음

## 결정

- 위 결정표.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 스택 문서의 명령은 `Commands`라는 영어 제목의 절에 둠 (추정): 스킬이 제목으로 찾는다.
- 검사로 막는 규칙 표(Konsist)도 Spring 참고 문서로 옮김 (추정): Kotlin 검사 도구의 규칙이다.
- `checks`도 `Commands`도 없으면 폴더의 `AGENTS.md`에 적힌 명령을 쓰고, 그것도 없을 때 물음 (추정): 이미 있는 프로젝트가 업데이트 뒤 작업마다 질문을 받지 않게 한다.
- 이미 있는 테스트 `spring-exception`은 `backend/AGENTS.md`에 쓰기 서비스 규칙이 있다고 봄. 규칙이 있는 문서마다 예외가 바로 뒤에 있는지 보게 고치고, Spring application 문서에는 규칙이 꼭 있어야 함 (추정): 완료 기준의 설명과 명령은 그대로다. 단계 글의 "backend/AGENTS.md"와 "세 곳 모두"는 이제 맞지 않으며, 승인된 글이라 사람이 고칠지 정한다.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음. 문서와 스킬 글만 바뀐다.
