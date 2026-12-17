---
description: Read when you wonder why a pmaster update is applied by a person in their own terminal and not through Claude Code's permission prompt, or want to change who may apply an update.
---
# 0011 pmaster 업데이트 반영은 사람이 자기 터미널에서 한다

- 날짜: 2026-12-17
- Status: accepted by hyeonjun
- 기능: `product/features/pmx-update/` (TASKS.md T-018)
- Supersedes `0010-update-apply-asked-in-prompt.md`

## 맥락

0010은 AI의 Bash `scripts/pmx-update … --yes`를 guard가 명령 글을 해석해 허락 창으로 보내게 했다. 자율 작업의 검토 3회 동안 그 해석에서 치명적 지적이 3건·1건·3건 나왔다. 해석을 넓히면 `$?`·`$VAR`가 든 평소 명령을 막고, 좁히면 `cd scripts/lib/update && node run.mjs --yes …` 같은 길이 지나갔다. 반영 결과를 담는 옆 worktree는 자율 작업일 때만 보호돼, 사람 세션의 AI가 사람이 커밋하기 전에 그곳의 안전장치 파일을 바꿀 수 있었다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| guard가 명령 글을 해석해 허락 창(0010) | 창에서 바로 승인 | 셸 글 해석은 끝이 없고 평소 명령을 막음 |
| 스크립트가 CLAUDECODE면 `--yes` 거절 | 명령을 어떻게 감싸도 스크립트 안에서 판단, guard는 이미 CLAUDECODE 지우기를 막음 | 사람도 Claude 창의 `!`로는 반영 못 하고 터미널을 따로 열어야 함 |

## 결정

`scripts/lib/update/run.mjs`와 엔진 `scripts/lib/install/update.mjs`는 `--yes`가 있고 `CLAUDECODE`가 있으면 아무것도 바꾸지 않고 거절한다(AI가 CLAUDECODE를 지우는 흔한 명령은 guard가 막는다). 미리보기는 그대로 된다. guard의 pmx-update 해석(`updateCall`, `updateApply`)은 뺀다. guard는 업데이트 준비 worktree(`<프로젝트>-pmx-update-<버전>`)의 보호 경로를 자율 작업이 아닐 때도 지킨다(`contextFor`의 `others`). 다른 worktree(pmx-correct·judge의 scratch 복사본, 병렬 작업 폴더)는 전처럼 자율 작업에서만 지킨다 — 모두 지키면 그 흐름이 막혔다(검토 지적).

## 결과

- 사람이 Claude Code 밖 터미널에서 미리보기가 준 `Apply` 줄을 실행한다. 스킬은 그 줄을 보여 주고 기다린다.
- 자율 작업 거절(`PMX_AUTO_RUN`·살아 있는 실행 기록), 지문, `--accept-weaker`는 그대로다.
- CLAUDECODE 확인과 guard는 첫 겹이다. guard의 CLAUDECODE 지우기 검사(`env-files.mjs`)는 변수로 이름을 만들거나(`env -u ${K}CODE`) `node -e`로 지우는 길을 다 막지 못한다(ADR 0003과 같은 한계). 준비 worktree에서도 `git stash`·`checkout -- .`·`reset --hard`·`git worktree remove`는 보호 경로 검사를 거치지 않는다(이 checkout과 같은 빈틈). 반영은 새 브랜치에만 되고 합치기는 사람·CI가 한다.
