# 자율 작업의 git, 세션, 함께 만들기의 기획서를 위키로(wiki-plans-auto-git) intent

- 상태: 자율 작업이 정함 (2026-12-31, 사람 검토 없음)
- 계기: TASKS.md T-248. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "바뀐 git 설정은 왜 되돌리나", "세션의 git은 왜 GitHub에 닿지 않나", "큰 작업은 어떻게 나누고 어떤 순서로 합치나"를 위키에서 찾는다. 지금은 끝난 기능 11개의 기획서 22개에 흩어져 있고, 큰 작업을 나누는 `scripts/pmx-session`을 설명하는 페이지가 없다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `architecture/split-work.md` (새로) | 큰 작업을 조각으로 나누기, 겹침의 규칙, 합치는 순서, 새 창으로 열기, PR 목록 | `scripts/lib/session.mjs`, `scripts/pmx-session`, `scripts/lib/terminals/**` |
| `architecture/autonomous-parallel.md`, `architecture/autonomous-sessions.md`, `architecture/autonomous-judging.md`, `architecture/autonomous-resume.md`, `architecture/comparison-base.md` | 빠진 것과 원본 표시만 더함 | 그대로 |
| `decisions/autonomous-git.md` (새로) | 고른 것, 버린 것, 이유, 정한 쪽 | 없음 |
| `lessons/autonomous-git.md` (새로) | 겪은 일, 잰 수, 고칠 때와 시험을 쓸 때 배운 것 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 30693d4a의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다.
- `cut-off-wait`에는 기획서가 없다. 남는 `progress.md`에서 정한 것과 배운 것만 옮긴다.

## 범위 밖
- git, 세션, 함께 만들기의 동작을 바꾸기

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 큰 작업 나누기를 새 페이지로 둠 (추정): `/pmx-auto`를 쓰지 않는 사람의 창에서도 쓰는 기능이라 자율 작업 페이지와 읽는 때가 다름
- 결정과 배운 점을 `decisions/autonomous-work.md`에 더하지 않고 새 페이지로 둠 (추정): 판정과 재개, 시작과 보고도 따로 있음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
