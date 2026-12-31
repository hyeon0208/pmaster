# 업데이트, 기록 정리, 작업 목록과 이어 하기의 기획서를 위키로(wiki-plans-update-status) intent

- 상태: 자율 작업이 정함 (2026-12-31, 사람 검토 없음)
- 계기: TASKS.md T-251. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "업데이트는 왜 사람이 터미널에서 반영하나", "문서를 읽었는지는 무엇으로 아나", "검사 기록은 언제 지워지나", "작업의 단계는 왜 기록에서 계산하나"를 위키에서 찾는다. 지금은 끝난 기능 8개의 기획서 18개에 흩어져 있고, 문서 guard와 쌓이는 기록을 설명하는 페이지가 없다.
- 동작은 바뀌지 않는다. 문서와 테스트만 바꾼다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `architecture/docs-guard.md` (새로) | 문서를 읽었는지 판단하는 법, 대화 기록을 읽는 법, 막지 못하는 것 | `scripts/lib/docs-guard.mjs` |
| `architecture/records.md` (새로) | 쌓이는 기록을 지우는 규칙: 검사 증거, 실수 기록, 함께 쓰는 상태 파일, 문서 목록 검사 | `state-file.mjs`, `mistakes.mjs`, `verify/evidence.mjs` |
| `architecture/pmx-update.md`, `pmx-update-safety.md` | 빠진 것과 원본 표시만 더함 | `old-plan.mjs`, `ci-changes.mjs`를 더함 |
| `architecture/status-and-resume.md` | 빠진 것과 원본 표시를 더하고, 지금과 다른 한계 한 줄을 고침 | 그대로 |
| `decisions/update-and-records.md` (새로) | 고른 것, 버린 것, 이유, 정한 쪽 | 없음 |
| `lessons/update-and-records.md` (새로) | 겪은 일, 고칠 때와 시험을 쓸 때 배운 것 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 99839c5b의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다. T-240이 바꾼 업데이트의 모습도 코드에서 본다.
- 원본을 가리키던 `docs/adr/0003`, `docs/adr/0004`의 경로를 새 페이지로 고친다.

## 범위 밖
- 업데이트, 문서 guard, 기록 정리, 작업 목록의 동작을 바꾸기
- 사용법 문서(`docs/pmaster/`)를 고치기

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 문서 guard와 쌓이는 기록을 두 페이지로 나눔 (추정): 고치는 코드와 읽는 때가 다름
- 결정과 배운 점은 업데이트, 기록, 작업 목록을 묶어 한 쪽씩 둠 (추정): 다른 주제의 작업과 같은 모양이고, 셋으로 나누면 한 쪽이 너무 짧음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
