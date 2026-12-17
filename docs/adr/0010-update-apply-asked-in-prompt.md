---
description: Read when you wonder why applying a pmaster update needs the preview's digest and Claude Code's permission prompt, why the update code comes from the new release, or want to change who may apply an update.
---
# 0010 pmaster 업데이트 반영은 새 버전 코드가 하고, 사람은 허락 창에서 승인한다

- 날짜: 2026-12-17
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/pmx-update/` (TASKS.md T-018, intent 결정 ②⑤)

## 맥락

업데이트는 guard가 AI에게 막는 보호 경로(scripts/, .claude/, .githooks/)를 바꾼다. 사람이 승인한 intent는 "AI가 아니라 업데이트 스크립트가 원본을 복사, 사람이 [적용]을 누른 뒤에만", "자율 작업 중에는 막기"를 정했다. 보호 파일 Edit은 이미 Claude Code 허락 창으로 묻는다(ADR 0007).

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 프로젝트의 얇은 시작기가 새 태그를 받아 그 버전의 엔진 실행 | 새 버전만 아는 설정 이름·파일 배치를 씀 | 내려받은 코드를 실행(원본을 미리보기에 보이고, 공식이 아닌 원본은 사람이 `--source`로 직접 적어야 함) |
| 엔진을 프로젝트에 복사해 둔 옛 코드로 반영 | 오프라인 | 나중에 바뀐 이름을 모름 |
| [적용] = `--yes <미리보기 지문>`, AI의 Bash 호출은 guard가 허락 창(ask)으로 | ADR 0007과 같은 장치, 사람이 실제 명령을 봄, 미리보기와 다른 반영은 지문이 막음 | 실제 창 동작은 사람 확인 필요 |
| 스킬의 AskUserQuestion만 | 단순 | AI가 건너뛸 수 있음 |
| CLAUDECODE가 있으면 거절 | 사람 터미널만 | 사람의 `! scripts/pmx-update`도 막힐 수 있음 |

## 결정

`scripts/pmx-update`(→ `scripts/lib/update/run.mjs`)가 원본을 임시 폴더에 clone하고 대상 태그의 `scripts/lib/install/update.mjs`를 실행한다. 원본은 명령줄 `--source`(https 또는 로컬 경로), 아니면 공식 저장소. 기록의 원본이 공식이 아니면 사람이 `--source`로 직접 적어야 한다(커밋된 기록을 바꿔 다른 코드를 받게 하지 못하게). 미리보기가 계획 전체의 지문을 내고, `--yes`에는 그 지문이 있어야 한다. guard는 명령 조각(따옴표 안 글·`$(…)` 포함)이 `pmx-update`·`update/run.mjs`·`install/update.mjs`와 `--yes`를 함께 담으면 적용 호출로 보고, 명령 전체가 그 한 줄일 때만 허락 창으로 보낸다. 감싼 형태(`time`·`sudo`·`bash -c` 등), 이은 명령, 사람이 답할 수 없는 모드·세션, 자율 작업 세션은 막는다. 스크립트도 `PMX_AUTO_RUN`이나 살아 있는 자율 작업 기록이 있으면 거절한다.

반영은 사람의 checkout이 아니라 프로젝트 옆 worktree의 새 브랜치(`git.mergeInto` 브랜치에서 시작하고, 그 브랜치에 있을 때만)에 쓰고 그곳에서 verify를 돌린다(2026-12-17 검토 2회차): 지금 도는 세션의 hook·guard가 검토와 합치기 전에 새 릴리스 것으로 바뀌지 않게, 다른 브랜치의 일이 섞이지 않게.

## 결과

- 승인 기록은 없다. 승인은 허락 창의 답뿐이다(ADR 0007과 같음).
- 반영은 새 브랜치에만 되고 `scripts/verify`가 통과해야 커밋한다. 합치기는 사람·CI.
- guard는 첫 겹이라 `node -e` 같은 우회는 막지 못한다. 실제 창이 뜨는지는 사람 확인 작업(TASKS.md)으로 남긴다.
