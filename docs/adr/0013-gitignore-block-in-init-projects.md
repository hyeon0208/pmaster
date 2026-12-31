---
description: Read when you wonder why a pmx-init project's .gitignore has a pmaster block, how projects made before it get one, or want to change what the block holds.
---
# 0013 pmx-init 프로젝트의 .gitignore도 pmaster 블록을 가진다

- 날짜: 2026-12-18
- Status: accepted — 자율 작업이 정하고 hyeonjun이 2026-12-31에 확정함(TASKS.md T-036)
- 기능: `product/features/pmx-update-followups/` (TASKS.md T-035 ④)

## 맥락

`.gitignore`는 `.claude/skills/*`를 무시하고 pmaster 스킬만 `!` 줄로 연다. pmx-update는 init 프로젝트의 `.gitignore`를 다루지 않아(통째로 바꾸면 프로젝트의 `.env` 줄이 빠질 수 있음) 새 스킬 폴더가 무시됐다. adopt 프로젝트는 처음부터 블록이 있다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 스킬 줄만 블록, 옛 프로젝트는 pmaster가 쓴 줄을 그 자리에서 블록으로 | 새 스킬이 따라감, 다른 무시 규칙은 순서까지 그대로 | 옛 줄을 정확히 같은 글로만 알아봄 |
| 옛 프로젝트는 늘 고를 것 | 묻지 않고 바꾸지 않음 | 기본이 keep이라 대부분 고쳐지지 않음 |
| 파일 끝에 블록을 더함 | 단순 | 뒤의 `.claude/skills/*`가 프로젝트의 `!.claude/skills/내것/`을 가림 |

## 결정

블록에는 `.claude/skills/*`, pmaster 스킬의 `!` 줄, `.claude/settings.local.json`만 둔다. `.pmaster/`·`node_modules` 줄은 전처럼 블록 밖이다. 블록이 없는 프로젝트는 같은 줄만 빼고 `.claude/skills/*` 자리에 블록을 둔다(`withIgnoreBlock`). 그 줄을 프로젝트가 지웠으면 고를 것이고 기본은 그대로다. 블록 지문은 기록의 `blocks`에 남는다.

## 결과

- 프로젝트가 자기 스킬을 열려면 블록 뒤에 `!.claude/skills/<이름>/`을 적는다(전과 같은 규칙).
- 블록 안을 고치면 다음 업데이트에서 고를 것으로 나온다.
