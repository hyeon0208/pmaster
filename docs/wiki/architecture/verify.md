---
description: scripts/verify가 완료를 판정하는 법: 보는 차례, 세 가지 결과, 완료 기준을 함께 돌리기, 같은 실패를 세고 멈추기, 겹친 작업 번호
paths:
  - scripts/lib/verify/main.mjs
  - scripts/lib/verify/acceptance.mjs
  - scripts/lib/verify/tasks.mjs
  - scripts/lib/verify/evidence.mjs
---
# 완료 판정(scripts/verify)

`scripts/verify`는 작업이 끝났는지 정하는 하나뿐인 명령이다. 사람, AI, CI, 자율 작업의 실행기가 같은 코드를 쓴다. 쓰는 법과 설정은 `docs/pmaster/how-it-works.ko.md`와 `docs/pmaster/configuration.ko.md`에 있고, 이 페이지는 이 코드를 고칠 사람을 위한 것이다.

## 보는 차례

```mermaid
flowchart TD
  A["기준과 바뀐 파일 구하기"] --> B["acceptance.json 형식, TASKS.md, 위키 기록"]
  B --> C["테스트 수"]
  C --> D["기본 검사: 차례로"]
  D --> E["완료 기준: 함께 돌릴 수 있음"]
  E --> F["바뀐 기준, 새 기준의 red 확인"]
  F --> G["판정, 증거, 실수 기록"]
```

- 앞의 것이 실패해도 뒤를 계속 본다. 고칠 것이 한 번에 나온다.
- 자세한 것은 저마다 다른 페이지에 있다: [무엇과 견주나](comparison-base.md), [테스트 세기](test-counting.md), [명령 돌리기와 끊기](check-commands.md), [구현 전 확인(red)](red-check.md), [CI의 검사](ci-checks.md), [실패한 테스트의 이름](test-reports.md), [위키 기록](task-end-record.md).
- 전체 테스트가 방금 통과시킨 테스트를 가리키는 완료 기준은 그 결과를 쓴다([0019](../../adr/0019-suite-results-reused-for-acceptance.md)). merge-base에 없던 새 기준은 언제나 직접 돌린다.

## 결과

| 결과 | 종료 코드 | 언제 |
|---|---|---|
| VERIFIED | 0 | 모두 통과 |
| NOT VERIFIED | 1 | 하나라도 실패. 결정하지 못한 것이 함께 있어도 이쪽 |
| INCONCLUSIVE | 2 | 실패는 없고, 결정하지 못한 것(도구가 없음, 시간 초과, 기준 브랜치가 없음)이나 불안정한 것(실패한 뒤 다시 돌려 통과)이 있음 |

- INCONCLUSIVE는 통과가 아니다. 환경 탓인 것을 코드의 실패로 적지 않으려고 따로 둔다.
- 견줄 기준을 찾지 못하면 `base branch` 줄이 INCONCLUSIVE가 된다. 검사는 그대로 돌아서 실패가 있으면 1로 끝나고, 까닭과 할 일도 함께 나온다.
- 인자가 틀렸거나 `--base`에 준 이름이 없으면 아무것도 돌리지 않고 2로 끝난다. hook이 돈 흔적이 없는 Codex 세션도 같다([Codex 세션](codex-sessions.md)).

## 도는 동안과 밖에서 끊길 때

- 실행마다 `.pmaster/evidence/<기능>/<시각>-<4자>/`에 `result.json`과 로그를 쓴다.
- 지금 도는 명령과 시작 시각은 그 폴더의 `running.json`에 있다. 여럿이면 가장 먼저 시작한 것이 앞에, 나머지 이름은 `others`에 있다. 도는 것이 없으면 파일을 지운다.
- SIGHUP, SIGINT, SIGTERM을 받으면 돌던 명령을 모두 끝내고, 임시 폴더와 red 확인의 임시 worktree를 지우고, 무엇을 돌리던 중이었는지 stderr에 적고 끝난다. 명령은 자기 프로세스 묶음에서 돌아 Ctrl-C가 닿지 않으므로 verify가 직접 끝내야 한다.

## 완료 기준을 함께 돌리기

- `workflow.config.json`의 `verify.parallel`이 동시에 돌리는 수다(1~16). `"auto"`는 코어 수만큼, 최대 6이다. 없으면 하나씩 돈다: 연결한 프로젝트의 기준은 포트, DB, 빌드 폴더를 함께 쓸 수 있다.
- `verify.alone`에 적은 항목(`기능/항목` 또는 `기능/*`)은 나머지가 끝난 뒤 하나씩 돈다. 맞는 항목이 없는 값은 보고에 한 줄로 알린다. 이름이 바뀌면 혼자 돌아야 할 항목이 말없이 함께 돌기 때문이다.
- 이 저장소는 `"auto"`를 쓰고, 시간을 재는 `verify-hung-check/hung-check-named`만 혼자 돌린다.
- 결과의 순서는 끝난 순서가 아니라 파일의 순서다. 다시 돌리기, 불안정, 시간 초과의 규칙은 하나씩 돌 때와 같다.
- 한 항목을 아예 돌리지 못해 예외가 나면 함께 돌던 것도 끝낸다.
- `acceptance.json`에는 새 칸을 넣지 않는다. CI의 `Verify (base checks)`는 main의 검사기로 읽으므로 모르는 칸이면 떨어진다. 그래서 이 설정은 `workflow.config.json`에 있다.

## 같은 실패를 세고 멈추기

- 실패마다 서명이 있고([실패한 테스트의 이름](test-reports.md)), 같은 서명이 `maxSameFailure`번(기본 3) 연달아 나오면 보고에 `STOP`이 나온다. 판정은 바꾸지 않는다. 다시 해 보기를 멈추고 사람에게 묻게 하는 신호다.
- 횟수는 앞선 실행의 `result.json`에서 센다([0004](../../adr/0004-same-failure-count-from-evidence.md)). VERIFIED에서 끊기고, 통과한 기준이 전보다 늘면 다시 센다.
- 읽을 출력도 까닭도 없는 실패는 원인이 같은지 알 수 없어 두 배(기본 6번)에서 멈춘다([0016](../../adr/0016-no-output-failure-counted-apart.md)). 보고에 종료 코드와 "출력이 남게 명령을 바꾸라"는 말이 함께 나온다. 출력이 비어도 verify가 적은 까닭이 있으면 그것으로 센다.
- 그 실행에 실패가 하나도 없으면 결정하지 못한 것과 불안정한 것을 센다. 시간 초과의 서명은 늘 `timed out` 하나다: 그때까지의 출력과 프로세스는 돌릴 때마다 다르다.
- STOP은 그 기능의 `progress.md`에, 기능이 없으면 `.pmaster/state/same-failure.log`에도 남는다.
- 증거는 기능마다 최근 max(5, `maxSameFailure`)개와 마지막 VERIFIED를 남긴다. 30일이 지난 것은 마지막 VERIFIED만 남긴다.

### 실수 기록에 넣는 것

- 진짜 실패만 `.pmaster/mistakes.jsonl`에 적는다. INCONCLUSIVE와 불안정은 STOP이 났을 때만, 출력 없는 실패는 STOP이 나도 적지 않는다: 원인이 다른 실패가 실수 하나로 묶인다.
- 이름 있는 브랜치에서, 진행 중인 작업이 하나일 때(또는 `--feature`)만 적는다. CI와 judge의 폴더에서는 적지 않고, red 단계(새 기준만 있고 구현이 없음)에서는 STOP이 난 것만 적는다.
- 기본 검사와 완료 기준이 같은 테스트로 실패하면 검사 줄만 남긴다(`mistakes.mjs`의 `dropEchoes`). 걸린 시간만 다른 것은 같은 실패다.

## TASKS.md에서 보는 것

- 모든 작업 줄에 `verify:`가 있어야 하고, 진행 중인 기능에는 `acceptance.json`이 있어야 한다.
- **번호 하나는 작업 하나다**(`numbersUsedTwice`, [0044](../../adr/0044-new-duplicate-task-numbers-fail.md)). 번호로 작업을 찾는 곳은 한 줄만 보므로, 겹치면 다른 작업이 소리 없이 사라지거나 끝난 것으로 읽힌다.
  - 번호마다 줄 수를 merge-base의 `TASKS.md`와 견준다. 이 변경이 늘렸으면 실패, 전부터 그랬으면 `note`다. 겹친 번호의 총수로 견주면 하나를 고치고 하나를 만든 것이 보이지 않는다.
  - 들여쓴 줄도 센다. 코드 블록의 예시는 세지 않는다. 같은 작업이 두 칸에 있는 것도 똑같이 다룬다. merge-base에 `TASKS.md`가 없으면 모두 이 변경이 만든 것으로 본다.
  - `scripts/land --ci`는 origin의 최신 기준 브랜치와 합친 `TASKS.md`를 같은 함수로 본다. 새로 겹치거나, 전부터 겹친 번호의 작업을 끝내면 올리지 않는다. 충돌과 겹친 번호를 다시 보기 기록보다 먼저 본다: 고치면 내용이 바뀌어 그 기록이 무효가 된다.
  - 두 브랜치는 서로의 번호를 볼 수 없다. 검사가 끝난 뒤 다른 PR이 먼저 머지되면 겹친 채 들어갈 수 있고, 다음 verify가 `note`로 알린다.

왜 이렇게 했나: [결정](../decisions/verify.md). 겪은 일: [배운 점](../lessons/verify.md).

원본: `product/features/verify-parallel/`, `product/features/no-output-failure/`, `product/features/failure-signature/`, `product/features/task-number-twice/`, `product/features/verify-needs-base/`, `product/features/verify-hung-check/`의 기획서와 검토 기록(커밋 4c45bbb2), 결정 기록 0004, 0016, 0019, 0044

코드와 견줌: 2026-12-30 (4c45bbb2d477)
