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

`scripts/lib/update/run.mjs`와 엔진 `scripts/lib/install/update.mjs`는 `--yes`가 있고 `CLAUDECODE`가 있으면 아무것도 바꾸지 않고 거절한다. 미리보기는 그대로 된다. guard의 pmx-update 해석(`updateCall`, `updateApply`)은 뺀다. guard는 같은 저장소의 다른 worktree의 보호 경로를 자율 작업이 아닐 때도 지킨다(`contextFor`의 `others`).

## 결과

- 사람이 Claude Code 밖 터미널에서 미리보기가 준 `Apply` 줄을 실행한다. 스킬은 그 줄을 보여 주고 기다린다.
- 자율 작업 거절(`PMX_AUTO_RUN`·살아 있는 실행 기록), 지문, `--accept-weaker`는 그대로다.
- 사람 세션에서도 다른 worktree(예: `pmx-session`의 병렬 작업 폴더)의 보호 파일을 이 세션에서 고칠 수 없다. 그 폴더의 세션에서 고친다.
