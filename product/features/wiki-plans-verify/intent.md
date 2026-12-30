# 완료 판정과 테스트 세기의 기획서를 위키로(wiki-plans-verify) intent

- 상태: 자율 작업이 정함 (2026-12-30, 사람 검토 없음)
- 계기: TASKS.md T-243. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "verify는 어떻게 완료를 판정하나", "무엇과 견주나", "테스트를 어떻게 세나", "왜 이렇게 했나"를 위키에서 찾는다. 지금은 끝난 기능 17개의 기획서 36개에 흩어져 있다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` (`scripts/lib/`) |
|---|---|---|
| `architecture/verify.md` (새로) | 완료 판정의 차례와 결과, 완료 기준과 함께 돌리기, 같은 실패 세기, 겹친 작업 번호 | `verify/main.mjs`, `verify/acceptance.mjs`, `verify/tasks.mjs`, `verify/evidence.mjs` |
| `architecture/comparison-base.md` (새로) | 무엇과 견주나: 기준 브랜치를 정하는 규칙과 없을 때 | `verify/git.mjs` |
| `architecture/test-counting.md` (새로) | 테스트와 단언을 세는 법, 글과 코드 나누기 | `verify/test-count.mjs`, `verify/source-text.mjs`, `audit/audit.mjs` |
| `architecture/check-commands.md` (새로) | 검사 명령을 돌리고 끊는 법, 임시 폴더, 도구 오류 | `verify/run.mjs`, `verify/limited.mjs` |
| `architecture/stop-hook.md` (새로) | 멈추기 전의 확인, 제한 시간, 마지막 VERIFIED를 다시 쓰기 | `stop-hook.mjs`, `verify/last-verified.mjs` |
| `architecture/test-reports.md`, `architecture/autonomous-sessions.md`, `decisions/autonomous-work.md` | 빠진 것만 더함 | 그대로 |
| `decisions/verify.md`, `lessons/verify.md` (새로) | 고른 것과 버린 것, 겪은 일 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 4c45bbb2의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다.

## 범위 밖
- 검사의 동작을 바꾸기
- 검사의 복사본, 의존성, 전체 테스트의 시간, CI(T-245), 검토(T-244)

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 완료 기준을 넷이 아니라 셋으로 함: 지금은 지울 원본을 가리키는 문서가 없어 `links-follow`가 구현 전에도 통과함. 그래서 `plans-in-wiki`와 한 항목으로 묶음
- 페이지를 다섯으로 나눔 (추정): 한 쪽에 모두 적으면 100줄을 훨씬 넘고, 고치는 코드마다 읽을 것이 달라짐

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
