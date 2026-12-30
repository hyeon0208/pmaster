# 검사의 복사본, 의존성, 시간, CI의 기획서를 위키로(wiki-plans-check-speed) intent

- 상태: 자율 작업이 정함 (2026-12-31, 사람 검토 없음)
- 계기: TASKS.md T-245. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "구현 전 확인은 무엇을 복사하나", "설치가 멈추면 어떻게 되나", "CI는 테스트를 어떻게 나눠 돌리나", "land는 무엇을 보고 올리나", "왜 이렇게 했나"를 위키에서 찾는다. 지금은 끝난 기능 22개의 기획서 38개에 흩어져 있고, 구현 전 확인, 검사 증명, CI, land를 설명하는 페이지가 없다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `architecture/red-check.md` (새로) | 새 기준이 구현 전에 실패했는지 보는 법, 패키지를 링크하고 복사하는 법, 두고 오는 파일 | `red.mjs`, `copy-files.mjs` |
| `architecture/check-proof.md` (새로) | 검사 증명의 세 경우, 의존성 설치와 제한 시간, 설치 실패를 견주는 법 | `prove-check.mjs`, `scripts/worktree-deps` |
| `architecture/ci-checks.md` (새로) | CI의 작업들, 네 대가 나눠 돌린 결과를 받아 쓰는 조건, 긴 테스트 파일 | `suite-part.mjs`, `suite-parts.mjs`, `reuse.mjs`, `suite-report.mjs`, `side-by-side.mjs`, `file-times.json` |
| `architecture/landing.md` (새로) | `scripts/land`가 올리기 전에 보는 것, 커밋 메시지를 찾는 법 | `land.mjs` |
| `architecture/check-commands.md`, `architecture/test-counting.md`, `architecture/autonomous-sessions.md`, `architecture/autonomous-merge-gate.md` | 빠진 것과 원본 표시만 더함. 의존성 설치의 공통 규칙은 `check-proof.md`로 옮기고 링크함 | 그대로 |
| `decisions/check-speed.md` (새로) | 고른 것, 버린 것, 이유, 정한 쪽 | 없음 |
| `lessons/check-speed.md` (새로) | 겪은 일, 잰 수, 시험을 쓸 때 배운 것 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 f3fddf00의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다.
- `test-gaps`와 `main-ci-busy`에는 기획서가 없다. 남는 `progress.md`에서 정한 것과 배운 것만 옮긴다.

## 범위 밖
- 검사, CI, land의 동작을 바꾸기
- 되돌리기 예외를 없앨지(T-084는 사람이 정함)

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 결정과 배운 점을 `decisions/verify.md`에 더하지 않고 새 페이지로 둠 (추정): 한 쪽에 적으면 100줄을 넘음
- 의존성 설치를 검사 증명과 한 페이지에 둠 (추정): 증명이 설치의 결과를 견주므로 함께 읽어야 함

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
