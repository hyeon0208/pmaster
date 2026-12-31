---
description: 자율 작업 실행기의 흐름, 역할, 고정한 검사 도구, 상태 파일, 그리고 어느 파일을 고치든 지킬 규칙과 더 읽을 페이지
paths:
  - scripts/lib/auto/**
  - scripts/lib/review/**
  - scripts/pmx-auto
  - .claude/skills/pmx-auto/**
---
# 자율 작업 실행기

자기 전에 사람이 `/pmx-auto <범위>`를 치고 [시작]을 고르거나 하던 창에서 [말로 맡기면](autonomous-start.md), Claude 밖에서 도는 실행기가 작업을 기획·구현·검토하고(겹치지 않는 작업은 기본 2개까지 함께) 하나씩 머지한 뒤 아침에 GitHub 이슈로 보고서를 낸다. `git.autoMerge`(기본 false)가 켜진 저장소에서만 시작한다. 머지까지만 하고 배포는 하지 않는다.

사람이 쓰는 법은 [자율 작업](../features/autonomous-work.md), 머지되는 조건은 [자율 작업의 승인과 머지 조건](../policy/autonomous-merge.md)에 있다.

## 흐름

```mermaid
flowchart TD
  A["/pmx-auto 범위 (사람이 친 대화 창)"] --> B[스킬: 작업 목록, scripts/pmx-auto check]
  B --> C{"[시작]"}
  C -->|hook이 승인 기록| D[실행기: 판정 장치 고정, 보고서 이슈]
  D --> E["작업: worktree, 리더 claude -p (겹치지 않으면 함께)"]
  E --> B2{리더가 막혔다고 끝냈나}
  E -->|"로그인이 끊김, 3시간쯤 닿지 못함 (검토자도 같음)"| S["멈춤: 작업은 그대로, 다시 로그인하고 resume"]
  B2 -->|예| K2[바로 보류: PR이 있으면 초안, 다시 하지 않음]
  B2 -->|아니오| C2{완료 기준이 승인된 그대로인가}
  K2 --> L
  C2 -->|아니오| E
  C2 -->|예| F{CI만으로 판정할 수 있나}
  F -->|아니오| F2[고정 verify·audit] --> G
  F -->|예| G[push, PR]
  G --> H["승인된 범위 안 검토자 (10줄 이하는 검토 없음). CI만으로 판정하면 CI도 함께 기다림. 치명적 지적이 있으면 기다리지 않음"]
  H --> I{"머지 판정 (한 번에 한 작업)"}
  I -->|통과| J["gh pr merge --match-head-commit (main CI는 기다리지 않음)"]
  I -->|고칠 것| E
  J -->|GitHub의 필수 검사가 거절| J2[CI가 끝나기를 기다림] --> I
  I -->|같은 문제 3번| K[보류: 초안 PR]
  J --> L{남은 작업}
  K --> L
  L -->|있음| E
  L -->|없음| M[보류 작업 한 번 더, 최종 점검, 보고서, 정리]
```

## 누가 무엇을 하나

| 역할 | 어디서 | 하는 일 | 못 하는 일 |
|---|---|---|---|
| hook `scripts/lib/auto/hook.mjs` | 사람의 대화 창 | `/pmx-auto` 입력과 [시작] 답 기록, 실행기 띄우기, `status`·`stop`·`report` 처리(모델을 부르지 않음), `resume`은 실행기를 띄운 뒤 모델에게 넘겨 그 창이 지켜보게 함, 끝난 뒤 요약 한 번 보여 주기(`/pmx-status`로 막힌 입력에서는 건너뜀) | 화면 없는 세션(`CLAUDE_CODE_ENTRYPOINT=sdk-cli`)과 자율 작업 세션의 입력은 시작으로 받지 않음 |
| 시작한 창 | 사람의 대화 창 | [시작] 뒤 `scripts/pmx-auto watch --follow`로 진행을 한 줄씩 실시간으로 보여 줌(사용자 결정 2026-12-14). 창을 닫아도 작업은 계속되고 `/pmx-auto watch`로 다시 봄. `resume` 뒤도 같고, 끝나면 그 창에서 결과를 답함 | 작업을 직접 진행 |
| 실행기 `scripts/lib/auto/main.mjs`(시작 차례 `schedule.mjs`, 한 작업의 회차 `rounds.mjs`, 머지 `merge.mjs`) | 따로 도는 Node 프로세스 | worktree, push, PR, 검토자 실행, 머지 판정, 머지, 보고서, 정리 | 되돌리기 PR 머지 |
| 리더 | 실행기가 띄운 `claude -p --permission-mode auto --settings <고정 설정>`(`gh`와 git 로그인 없이, [세션](autonomous-sessions.md)) | 기획(결정은 `scripts/pmx-auto decide`, 기획 리뷰는 시작 화면에서 승인된 범위로. 작은 작업은 둘 다 건너뜀), 테스트, 구현(CI가 판정하면 관련 테스트만), 커밋, `add-task`(최대 3개) | push, PR, 머지(guard가 막음), 치명적 지적 닫기 |
| 검토자 | 실행기가 띄운 별도 세션·교차 검토 모델 | 그 커밋 하나를 서로 모르게 검토 | 코드 수정 |

## 어느 파일을 고칠 때든 지킬 것

- `schedule.mjs`, `rounds.mjs`, `merge.mjs`의 함수는 실행기(`Runner`)를 첫 인자 `runner`로 받고, `Runner`에는 그것을 부르는 한 줄짜리 메서드가 있다. 이 파일들은 `main.mjs`를 import하지 않고, 서로의 함수는 `runner.…`로 부른다: 테스트가 메서드를 바꿔 끼우면 나뉜 코드도 그것을 부른다. 아래에서 `this.…`라고 적은 것은 이 파일들에서는 `runner.…`다.
- origin이나 `gh`를 쓰는 새 코드는 `this.origin`에서 부르고, `gh`는 `origin.mjs`의 `gh`로 부른다: 제한 시간이 거기 있다([왜](autonomous-parallel.md)).
- 새 코드가 커밋의 내용을 판정에 쓰면 `this.copyDir(…)`에서 읽는다. 작업 폴더(`wt`)는 리더, 리베이스, push에만 쓴다.
- 새 코드도 `origin/main`이라는 짧은 이름을 git에 넘기지 않는다. `verify/git.mjs`의 `ORIGIN_MAIN`을 쓴다([왜](autonomous-merge-gate.md)).
- 받은 폴더에서 git을 띄우는 함수를 새로 만들면 `gitEnv(폴더)`를 환경으로 준다(빠뜨리면 사람의 설정으로 읽음). 폴더는 실제 위치로 알아보므로 경로를 다르게 적거나 그 안의 폴더를 주어도 같다([왜](autonomous-judging.md)).
- 새 코드가 사람의 저장소에서 더 받을 것이 있으면 `personOf`에 더한다([왜](autonomous-judging.md)).
- 새 코드가 git, `gh`, 세션의 말을 보류 이유에 넣을 때도 `publicWords`를 거친다(`Runner.told`는 원래 말을 로그에도 남김). 이유는 공개 이슈에 실릴 수 있다([왜](autonomous-judging.md)).
- 여러 작업이 함께 도는 코드에서는 기다리는 곳(`await`)마다 다른 작업이 `run`을 저장할 수 있다: 함께 바뀌어야 하는 값(`run`, 작업 상태)은 `transitions.mjs`의 함수 하나로 바꾸고, 바로 저장할 때는 `Runner.change`에 넘긴다. `change`는 기다리는(`async`) 함수를 거절한다.
- 사람에게 보이는 새 글은 `scripts/lib/auto/text.mjs` 표의 세 언어에 함께 넣는다(표 밖의 한국어와 빠진 칸은 `auto-language.test.mjs`가 잡음).

## 어느 파일이 어느 페이지인가

`main.mjs`에는 시작, 재개, 판정할 저장소, 검토자 부르기, 보고서가 있어 아래 페이지를 모두 읽는다. 새 파일을 만들면 이 표와 맞는 페이지의 `paths`에 더한다.

| 페이지 | 파일 (`scripts/lib/`) |
|---|---|
| [함께 만들기와 함께 쓰는 .git](autonomous-parallel.md) | `auto/order.mjs`, `auto/record-conflict.mjs`, `auto/shared-git.mjs`, `auto/origin.mjs`, `auto/schedule.mjs`, `auto/rounds.mjs`(`turn`, `rebase`), `auto/merge.mjs`, `auto/transitions.mjs`, `auto/runner-git.mjs` |
| [승인과 머지 조건](../policy/autonomous-merge.md) (정책) | `auto/gate.mjs`(`gateReasons`), `review/lineup.mjs`(인원), `auto/rounds.mjs`, `auto/merge.mjs` |
| [머지 관문](autonomous-merge-gate.md) | `auto/gate.mjs`, `auto/ci.mjs`, `auto/criteria.mjs`, `auto/claude.mjs`(`blockedReason`), `auto/schedule.mjs`(`readMain`, `fixMain`), `auto/rounds.mjs`, `auto/merge.mjs`, `auto/prompts.mjs`, `auto/frozen-checks.mjs`, `auto/runner-git.mjs`(`acceptanceAt`) |
| [따로 만든 저장소에서 판정하기](autonomous-judging.md) | `auto/copy.mjs`, `auto/shared-git.mjs`(`gitState`), `review/patch.mjs`(`givenOf`), `review/change.mjs`, `scripts/check-secrets`, `auto/rounds.mjs`, `auto/frozen-checks.mjs`, `auto/runner-git.mjs` |
| [검토자](autonomous-review.md) | `auto/review.mjs`, `auto/gate.mjs`(`openCriticals`), `auto/claude.mjs`(`handedIn`, `limitOf`), `review/`의 모든 파일, `cross-review.mjs`, `auto/rounds.mjs`(`reviewsNow`), `auto/prompts.mjs`(`fixPrompt`) |
| [이어받기와 줄 서기](autonomous-handover.md) | `auto/queue.mjs`, `auto/criteria.mjs`(`carriedCriteria`), `auto/watch.mjs`(다음 실행으로 넘어갈 때), `auto/runner-git.mjs`(`personOnlyIn`), `auto/rounds.mjs`(`carry`, `notToPush`), `auto/prompts.mjs` |
| [시작](autonomous-start.md) | `auto/hook.mjs`, `auto/words.mjs`, `transcript-lines.mjs`, `auto/person-decides.mjs`, `auto/text.mjs`(`said`), `auto/ci.mjs`(`branchRules`), `auto/prompts.mjs`, `scripts/pmx-auto`와 스킬 |
| [알림과 보고서](autonomous-report.md) | `auto/report.mjs`, `auto/notify.mjs`, `auto/watch.mjs`, `auto/text.mjs`, `auto/state.mjs`(`runAlive`, `pendingStart`), `auto/check-logs.mjs`(이름), `auto/ci.mjs`(`ciFailure`), `auto/rounds.mjs`(PR 본문), `auto/prompts.mjs`(기록 표시), 스킬 |
| [비용](autonomous-cost.md) | `auto/claude.mjs`(`runWithLimits`, `parseStream`), `auto/review.mjs`, `auto/report.mjs`(`costLine`) |
| [이어 가기](autonomous-resume.md) | `auto/record.mjs`, `auto/state.mjs`, `auto/criteria.mjs`(`changedCriteria`), `auto/freeze.mjs`(`hashDir`), `auto/transitions.mjs`, `auto/merge.mjs`(`reconcile`), `auto/rounds.mjs` |
| [세션과 작업 폴더](autonomous-sessions.md) | `auto/claude.mjs`, `auto/leftovers.mjs`, `auto/freeze.mjs`, `auto/check-logs.mjs`, `auto/rounds.mjs`, `auto/prompts.mjs`, `auto/frozen-checks.mjs`, `auto/runner-git.mjs` |

## 판정 장치 고정

시작할 때 origin이 답한 main의 커밋에서 `scripts/`, hook(명령 경로를 복사본으로 바꿈), `package.json`의 scripts, `workflow.config.json`을 `~/.pmaster/auto/<저장소>/runs/<id>/frozen`에 읽기 전용으로 복사하고 해시를 남긴다. 사람의 폴더에서 가져오지 않으므로 거기서 고치던 것은 판정에 들지 않고, 새 실행도 이 복사본의 실행기로 돈다([이어받기와 줄 서기](autonomous-handover.md)). 링크는 가리키는 내용으로 복사하므로 복사본에는 링크가 없고, 뒤에 생긴 링크는 내용이 같아도 바뀐 것으로 본다(node는 링크된 파일이 부르는 파일을 링크가 가리키는 폴더에서 읽음). 리더 세션은 프로젝트 hook과 고정 hook이 함께 도는데, 막는 쪽은 고정 hook이 이긴다. Stop hook은 `PMX_AUTO_RUN`이 있으면 고정 복사본만 판정하고, 리더의 마지막 답(`last_assistant_message`)이 막힘이거나 CI가 판정하면(`PMX_AUTO_CI`) 검사를 돌리지 않고 멈춤을 허락한다. `resume`은 고정 복사본의 실행기로 돌되, 그 복사본이 그대로인지 먼저 확인한다([이어 가기](autonomous-resume.md)).

## 상태 파일 (`~/.pmaster/auto/<저장소>/`)

| 파일 | 쓰는 쪽 | 내용 |
|---|---|---|
| `pending.json` | hook, `prepare` | 사람이 친 범위, 작업 목록, 검토자 범위(정하지 않았으면 `default`), Codex를 쓰는지, 출력한 화면 글 |
| `handover/<목록>.json` | hook(guard) | 말로 맡긴 문장과 작업 목록. 목록 파일마다 하나라 두 창에서 맡겨도 섞이지 않음. `scripts/pmx-auto handover`가 한 번 읽고 지움 |
| `queue/<시각>.json` | `handover`, 실행기 | 도는 실행 뒤에 줄 선 작업 목록과 맡긴 말, 브랜치의 커밋. 지운 쪽이 맡음 |
| `not-started.json` | 실행기 | 기다렸지만 시작하지 않은 작업과 까닭. 새로 시작하면 지움 |
| `approval.json` | hook, `handover`, 실행기(줄 선 것의 차례가 왔을 때) | [시작] 승인, 또는 말로 한 승인 |
| `used-words.json`, `last-stop.json` | `handover`, 정지 | 이미 쓴 말의 시각, 마지막으로 멈춘 시각 |
| `start.json` | hook, `handover`, 실행기 | 마지막으로 띄운 실행기의 pid, 시작 못 한 이유 |
| `run.json` | 실행기 | 작업 단계, PR, 머지 기록. 화면·hook·리더가 읽고, 재개는 믿지 않음 |
| `runs/<id>/run.json` | 실행기 | 끝까지 간 실행의 마지막 상태. 다음 실행이 `run.json`을 가져간 뒤에도 지켜보던 창이 읽음 |
| `runs/<id>/sealed/` | 실행기 | 재개가 쓰는 상태. origin `refs/pmx-auto/<id>`의 해시와 맞는 파일만 |
| `origin/` | 실행기 | 실행기가 fetch·push·봉인·`gh`를 하는 저장소. 실행이 끝나거나 멈추면 지움 |
| `stop` | hook(`stop`) | 있으면 새 머지를 막고 5초 안에 알아채 `claude` 세션(리더, 검토자)을 묶음째 끊음(SIGKILL까지 10초 더). 바깥 모델의 검토는 끊지 않음([검토자](autonomous-review.md)의 한계) |
| `runs/<id>/` | 실행기 | 고정 복사본, 검토 기록, 결정 의견, 로그, 통과하지 못한 고정 검사의 로그(`checks/`), 도는 단계가 시작하기 전의 git 설정과 표시(`git-before.jsonl`), git hook(`git-hooks-before.jsonl`)(로그인이 들 수 있어 본인만 읽음. 단계가 모두 끝나고 바뀐 것이 없으면 지움), 되돌리기 전의 git 설정과 hook(`git-put-back.jsonl`, 역시 본인만 읽음. 실행 기록과 함께 남음), 시작할 때의 origin 주소, git 설정, hook(`git-start.json`, 역시 본인만 읽음. 완료되면 지움), 판정에 쓰는 저장소(`git/`, 작업이 끝나면 지움), Codex가 실패했다는 표시(`codex-failed`, 리더의 `scripts/review`도 씀) |

작업 폴더(`~/.pmaster/auto-work/`)와 세션의 권한은 [세션과 작업 폴더](autonomous-sessions.md)에 있다.

원본: `docs/topics/autonomous-work.md`(흐름, 누가 무엇을 하나, 판정 장치 고정, 상태 파일. 2026-12-26에 옮김)
