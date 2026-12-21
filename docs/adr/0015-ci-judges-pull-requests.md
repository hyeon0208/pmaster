---
description: Read when you wonder why projects with pull requests have no judge agent, why the CI job "Verify (base checks)" is not a required check, or want to change who gives the completion verdict.
---
# 0015 pull request를 쓰는 프로젝트는 CI가 판정한다

- 날짜: 2026-12-21
- Status: accepted by hyeonjun
- 기능: `product/features/ci-judges/` (TASKS.md T-050)

## 맥락

판정 에이전트는 깨끗한 worktree에서 기준 브랜치의 `scripts/verify`와 `scripts/audit-run`을 돌리고 결과를 전했다. 스크립트 결과는 누가 돌려도 같다. 필요한 것은 AI가 아니라 "만든 쪽이 아닌 곳에서, 기준 브랜치의 스크립트로"라는 조건이다. 한편 같은 전체 검사가 로컬·판정·CI에서 차례로 세 번 돌았고(T-049에서 28분), 검토 지적을 고친 코드는 아무도 다시 읽지 않았다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 판정 에이전트를 그대로 둠 | 바꿀 것 없음 | 같은 검사를 한 번 더, 로컬 부하와 토큰 |
| 판정 에이전트가 코드도 리뷰 | 빈틈을 막음 | 검토자와 하는 일이 겹침 |
| CI가 기준 브랜치의 검사도 돌리고, 검토자가 고친 코드를 다시 봄 | 결과가 GitHub에 남음, 두 검사가 동시에 돎, 빈틈을 막음 | 문제가 PR을 연 뒤에 드러남, CI가 없는 곳에는 못 씀 |

## 결정

needPR·autoCommit·autoPush가 모두 true이고 워크플로에 `Verify (base checks)` 작업이 있으면 CI가 판정한다. 로컬 전체 검사와 판정 에이전트를 빼고, 같은 검토자가 고친 코드를 다시 본 기록(`re-review: CLEAR`)이 있어야 `scripts/land --ci`가 PR을 연다. 그 밖의 프로젝트는 판정 에이전트를 그대로 쓴다.

새 작업은 필수 검사로 등록하지 않는다. 검사 스크립트나 설정 형식을 정당하게 바꾸는 PR은 옛 검사로는 실패할 수 있고, 필수로 두면(관리자 예외도 꺼져 있음) 머지할 길이 없다. 실패는 PR에 빨간색으로 보이고 사람이 판단한다. 자율 작업은 모든 검사가 통과해야 머지한다.

## 결과

- 검사 문제는 PR을 연 뒤에 알게 된다. 머지 전인 것은 같다.
- 워크플로 파일 자체를 고치는 PR, `package.json`의 검사 명령이나 그 명령이 부르는 스크립트(`check:docs` 등)를 느슨하게 하는 PR은 이 작업으로 막지 못한다. 앞의 것은 보호 경로와 사람 확인으로 본다. 뒤의 것은 판정 에이전트도 막지 못했다.
- 검토자도 같은 모델이면 함께 놓치는 것이 있을 수 있다.
- 다시 보았다는 기록은 만든 쪽 에이전트가 적는다. `scripts/land --ci`는 기록이 지금 내용의 것인지만 확인한다.
