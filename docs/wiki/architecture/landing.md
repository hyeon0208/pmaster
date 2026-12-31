---
description: scripts/land가 끝난 변경을 커밋하거나 PR로 올리는 법: 설정마다 하는 일, 커밋 메시지를 찾는 차례, --ci가 올리기 전에 보는 것
paths:
  - scripts/lib/land.mjs
---
# 끝난 변경 올리기 (`scripts/land`)

검사를 통과한 변경을 `workflow.config.json`의 `git` 설정대로 커밋하고 올린다. main과 dev에 합치는 일은 어느 설정에서도 하지 않는다. 사람이 PR을 머지하거나 land가 보여 준 명령을 실행한다. 설정의 뜻은 `docs/pmaster/configuration.ko.md`에 있다.

## 설정마다 하는 일

```mermaid
flowchart TD
  A["기능 브랜치인가, PR 글이 있나"] --> B{"--ci"}
  B -->|예| C["충돌, 겹친 번호, 다시 보기 기록"] --> D["push하고 PR을 엶. 판정은 CI"]
  B -->|아니오| E{"autoCommit"}
  E -->|false| F["verify, audit-run"] --> G["사람이 실행할 명령을 보여 줌"]
  E -->|true| H["스테이지와 메시지 확인"] --> I["verify, audit-run"] --> J["커밋, 설정대로 push나 PR"]
```

- main, dev, 브랜치가 아닌 상태에서는 거절한다. hook이 돈 흔적이 없는 Codex 세션도 거절한다([Codex 세션](codex-sessions.md)).
- PR 글을 맨 먼저 본다. verify는 몇 분이 걸린다. `git.needPR`이 true이고 프로젝트에 PR 템플릿이 있으면 그것으로 쓴 글이 있어야 한다(`--body`, [글의 틀과 검사](writing-templates.md)). 이미 열린 PR은 새 글을 줄 때만 글이 바뀐다.
- `git.autoCommit`이 true이면 커밋할 것이 모두 스테이지되어 있어야 한다. 커밋은 verify가 본 것과 꼭 같아야 한다.
- `git.autoCommit`이 false(기본)이면 아무것도 커밋하지 않고 스테이지하지도 않는다. **기준과 테스트를 먼저, 나머지를 다음에** 커밋하는 두 명령을 보여 준다. CI의 [구현 전 확인](red-check.md)이 첫 커밋에서 실패를 봐야 한다.
- 다른 컴퓨터가 돌린 테스트 결과는 verify에 넘기지 않는다([CI의 검사](ci-checks.md)).
- PR 제목은 메시지나, 진행 기록과 고침 커밋을 뺀 커밋의 제목이다.

## 커밋 메시지 (`commitMessage`)

1. `--message`
2. `In Progress` 작업이 있으면 **그 줄의** `commit:`. 없으면 다른 줄에서 찾지 않는다.
3. 없으면 이번에 끝난 작업 하나의 `commit:`. pmx-run은 land 전에 작업을 `Completed`로 옮긴다.

- 이번에 끝난 작업은 마지막 커밋의 `TASKS.md`와 **지금 파일**을 견주어 찾는다. `autoCommit`이 false이면 아무것도 스테이지하지 않으므로 스테이지된 것을 보면 찾지 못한다. 번호와 제목으로 견준다: 끝난 줄의 글을 고친 것은 다시 끝난 것이 아니다.
- 끝난 작업이 없거나 둘 이상이면 짐작하지 않고 찾지 못했다고 한다. 틀린 메시지보다 빈칸이 낫다. 명령에는 `<commit message>`가 나온다.
- 번호를 글자로 찾지 않는다. 같은 번호는 다른 작업의 `depends:`에도 있고, `T-2`는 `T-20`에도 걸린다.

## `--ci`: CI가 판정하는 프로젝트

`git.needPR`, `autoCommit`, `autoPush`가 모두 true이고 워크플로에 `Verify (base checks)` 작업이 있을 때만이다(`ciJudges`). 하나라도 아니면 로컬 전체 검사와 judge 에이전트를 쓴다. 올리기 전에 차례로 본다.

1. 커밋하지 않은 것이 없다. 올리는 것은 마지막 커밋이다.
2. origin의 최신 기준 브랜치와 합쳐도 충돌이 없고, 작업 번호가 겹치지 않는다. 다시 보기보다 먼저 본다: 고치면 내용이 바뀌어 그 기록이 무효가 된다.
3. 검토자가 **지금 내용을** 다시 보았다는 기록(`re-review: CLEAR (<열쇠>)`)이 있다. 지적을 고친 뒤의 코드도 누군가 읽게 한다. 기록은 만든 쪽이 적으므로 land는 그것이 지금 내용의 것인지만 확인한다.

자율 작업은 land를 쓰지 않는다. 실행기의 검토자와 [머지 관문](autonomous-merge-gate.md)이 대신한다.

## 한계

- 작업을 옮긴 `TASKS.md`를 이미 커밋한 뒤 남은 변경은 메시지를 찾지 못한다. `--message`를 준다.
- `In Progress`에 작업이 둘 이상이면 첫 작업의 메시지를 쓴다.
- origin이나 git이 답하지 못하면 충돌을 보지 못하고 올린다. GitHub와 CI가 그때 말한다.

왜 이렇게 했나: [결정](../decisions/check-speed.md), [0015](../../adr/0015-ci-judges-pull-requests.md).

원본: `product/features/land-finished-message/`, `product/features/land-in-progress-message/`, `product/features/ci-judges/`의 기획서(커밋 f3fddf00)

코드와 견줌: 2026-12-31 (f3fddf005c1c)
