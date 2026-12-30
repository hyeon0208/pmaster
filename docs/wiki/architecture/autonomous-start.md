---
description: 자율 작업의 시작과 끝: 시작 승인, 말로 맡기기, main 보호 규칙 확인, 끝을 알리기, 사람에게 보이는 글의 언어와 PR 본문
paths:
  - scripts/lib/auto/hook.mjs
  - scripts/lib/auto/words.mjs
  - scripts/lib/transcript-lines.mjs
  - scripts/lib/auto/person-decides.mjs
  - scripts/lib/auto/notify.mjs
  - scripts/lib/auto/text.mjs
  - scripts/lib/auto/watch.mjs
  - scripts/lib/auto/report.mjs
  - scripts/lib/auto/state.mjs
  - scripts/lib/auto/ci.mjs
  - scripts/lib/auto/main.mjs
  - scripts/lib/auto/rounds.mjs
  - scripts/lib/auto/prompts.mjs
  - scripts/pmx-auto
  - .claude/skills/pmx-auto/**
---
# 자율 작업: 시작과 알림

## 시작 승인 (`scripts/lib/auto/hook.mjs` onAnswer)

승인되는 것은 사람이 화면에서 본 것이다. `prepare`는 출력한 화면 글(작업 줄과 이유, 검토자 줄, 알아 둘 것)을 작업 목록·범위와 함께 `pending.json`에 적고, hook은 사람이 답한 질문 글의 모든 줄을 순서·개수까지 그 글과 견준다.

- 공백 차이와 빈 줄은 무시한다. "준비" 줄만 이름 뒤에 `check` 결과를 한 줄로 덧붙일 수 있다.
- 제목·이유·알아 둘 것 등의 줄바꿈과 숨은 문자(제어, 폭 없는, 방향 바꿈)는 `prepare`가 빈칸으로 바꾼다. 화면 글에 있으면 hook은 줄바꿈으로 센다. 그래서 가짜 줄을 만들지 못한다.
- 같은 호출에서 다른 질문을 함께 물었으면 승인하지 않는다.
- 시작을 골랐는데 시작하지 않으면(글이 다름, 다른 언어의 질문, 준비 안 됨, 1시간 지남) 모델에게 이유(다른 줄)를 알리고 사람의 창에도 `systemMessage`로 바로 알린다. `pending.json`은 남아 같은 요청에서 다시 물을 수 있다.
- 백그라운드 창(`CLAUDE_CODE_SESSION_ATTENDED`가 0)에서는 답을 받을 때 대화 기록에서 사람이 친 `/pmx-auto <범위>`를 찾는다(`words.mjs` typedCommand). 입력 때 찾지 않는 까닭은 기록이 늦게 적힐 수 있어서다. `resume`은 보통 창에서만 된다.

## 말로 맡기기 (T-213, `docs/adr/0050`)

```mermaid
flowchart LR
  A["사람: 나머지는 자율작업으로 진행해줘"] --> B["대화 중인 AI: 작업 목록 파일, scripts/pmx-auto handover"]
  B --> C{"guard: 대화 기록에 사람이 친 말이 있나"}
  C -->|없음| X[막고 까닭을 알림]
  C -->|있음| D["handover/목록.json: 말, 목록, 작업마다 대화에 나온 것(handed)"]
  D --> M["handover: main을 받아 끝난 작업을 빼고, 폴더에 없는 번호를 찾음"]
  M --> E["목록과 준비 확인"]
  E -->|이미 도는 실행이 있음| Q["queue/: 끝나면 이어서 시작"]
  E -->|없음| F{"실행기가 run.json을 맡았나"}
  F -->|예| G[시작했다고 알림]
  F -->|아니오| X2[까닭을 알림]
```

- 확인은 `guard.mjs`가 명령을 돌리기 전에 한다(`words.mjs` grantHandover): 어느 파일이 이 창의 기록인지는 hook 입력만 믿을 수 있기 때문이다. 그래서 명령은 정해진 꼴 하나만 받는다. 변수, `cd`, 다른 명령을 붙이면 막는다.
- hook은 읽은 작업 목록까지 `handover/<목록>.json`(목록 파일마다 하나)에 적고 명령은 그것만 읽는다(한 번, 5분 안). 뒤에 파일을 바꿔도 소용없다. 통과하면 허락 창도 건너뛴다(`permissionDecision: allow`): 답할 사람이 없을 수 있다.
- 사람의 말은 줄 모양이 둘이다: `type: user`이고 `origin.kind: human`, 또는 AI가 일하는 중에 보낸 `attachment.type: queued_command`이고 그 안의 `origin.kind: human`. 압축 앞의 말도 같은 파일에 남아 있어 찾는다.
- 작업이 대화에 나왔는지는 사람의 말과 AI의 답에서 번호나 제목으로 본다. 도구 결과와 압축 요약은 세지 않는다: `TASKS.md`를 읽은 것만으로 모든 작업이 나온 것이 된다. `TASKS.md`에 있는 번호면 제목은 거기 것을 쓴다.
- 폴더는 GitHub의 main보다 뒤에 있을 수 있다(T-226, `words.mjs` handedOver). 그래서 폴더의 `TASKS.md`에 없는 번호는 명령이 main을 새로 받은 뒤 거기서 찾는다. hook은 네트워크를 기다릴 수 없어 번호와 제목이 나왔는지만 적는다. main에서 찾은 작업은 고른 까닭에 그렇게 적힌다.
  - 목록의 제목(폴더에 있는 번호면 폴더의 제목)이 대화에 나왔는데 main의 그 번호가 다른 작업이면, 번호가 나왔거나 "전부"라고 했어도 뺀다. 폴더에 있는 번호도 같다: 리더는 main에서 시작하므로 거기서 그 번호는 다른 작업이다. 하던 브랜치에서 이어 가는 작업(`from`)만 예외다. 그 브랜치의 `TASKS.md`가 어느 작업인지 말해 준다. 대화에서 새로 붙인 번호가 main에서는 다른 작업일 수 있고, 그러면 엉뚱한 작업이 머지된다. 제목은 온전히 같아야 한다(`sameTask`: 콜론 앞이나 줄 전체, 앞의 괄호는 없어도 됨. 백틱, 앞의 번호와 태그, 끝의 마침표는 보지 않음): "쿠폰 화면 삭제"는 "쿠폰 화면"이 아니다. 두 글자 제목도 견준다. 짧은 제목은 우연히 나올 수 있어 그것만으로 맡지 않을 뿐이다.
  - AI가 제목을 다른 말로 옮겨 적었으면, 그 제목에서 main의 줄에 없는 낱말의 절반 이상이 대화에서 그 번호 곁(같은 줄, 다음 번호 앞까지)에 나왔는지 본다(`otherTask`). 나왔으면 다른 작업으로 보고 뺀다. 나오지 않았으면 번호를 따르고, 고른 까닭에 목록의 제목을 함께 적는다. 제목 칸에 번호만 있으면 제목이 없는 것으로 본다.
  - main에서 이미 끝난 번호는 폴더에 남아 있어도 뺀다. 폴더의 제목이 달라도 뺀다. 제목까지 같으면 빠진 것이 아니라 main에 있는 것이다(`there`): 그것에 기대는 작업(`depends`)은 그 기댐만 지우고 맡는다(`main.mjs`의 `leaveOut`). 제목이 다르면 폴더의 작업은 main에 없으므로 그것에 기대는 작업도 함께 뺀다. 번호만 보면 있어야 할 코드 없이 뒤 작업만 머지된다. 끝난 작업의 브랜치(`from`)에 남은 것이 있는지는 보지 않고, 기대는 작업의 고른 까닭에 그렇게 적는다. 그 브랜치 위에 만든 작업은 커밋을 모두 가져간다([이어받기와 줄 서기](autonomous-handover.md)). 번호 없이 제목만 적힌 작업은 main에서 끝난 것 가운데 제목이 같은 줄이 하나일 때 그것으로 본다.
  - 폴더와 main 모두에 남아 있는 번호의 제목이 서로 다르고 대화에 제목이 나오지 않았으면 폴더의 제목으로 맡고, 고른 까닭에 main의 제목을 적는다. 한쪽에서 제목만 고쳤는지 다른 작업인지 알 수 없다.
  - 도는 실행 뒤에 줄을 섰으면 차례가 왔을 때 새로 받은 main으로 같은 판단을 다시 한다(`main.mjs`의 `judgedByMain`). hook이 본 것은 작업마다 `handed`에 남아 있다. 맡길 때 main의 작업과 같은 것이 확인됐으면(`sameAsMain`) 그 뒤 main에서 제목만 바뀌어도 같은 작업으로 본다. 앞 실행의 작업도 같다: 시작할 때의 `sameAsMain`이 `run.json`에 남고 `hasFinished`가 그것을 본다. `/pmx-auto <범위>`의 목록은 모델이 쓴 제목을 그대로 두므로, 폴더에 있는 그 번호의 제목으로도 견준다(`isOnMain`).
  - 어디에도 없는 번호는 제목이 대화에 나왔을 때만 맡는다. 번호만 나왔으면 `TASKS.md`에 없는 번호라고 말하고 뺀다.
  - main을 받지 못했거나 도는 실행 뒤에 줄을 설 때는 마지막으로 받은 main에서 찾고, 없으면 새것은 보지 못했다고 함께 말한다.
  - 명령은 목록을 거르기만 하고 작업을 더하지 않는다. "전부"일 때 main에만 있는 작업은 스킬이 main의 `TASKS.md`도 읽어 목록에 적어야 들어간다.
- 맡기는 말, 하지 말라는 말, "전부"는 한 문장 안에서 본다(`text.mjs`의 `said`). 맡기는 문장에 부정하는 말이 있거나 맡긴 뒤에 취소하는 말이 있으면 시작하지 않는다. "묻지 말고"처럼 다른 것을 가리키는 부정은 먼저 빼고 본다. 맡기지 않은 일이 머지되는 것보다 다시 말하는 것이 낫기 때문이다. "전부"는 작업을 가리킬 때만 센다("검토는 모두 끝났으니"는 아님).
- 명령은 시작하기 바로 앞에서 도는 실행, 정지, 이미 쓴 말인지를 다시 본다. 준비 확인에 시간이 걸리기 때문이다.
- 쓴 말의 시각은 `used-words.json`에, 마지막으로 멈춘 시각은 `last-stop.json`에 남는다. 시작하지 못한 것이 확실하면 쓴 말에서 뺀다.
- 하던 브랜치에서 이어서 하기, 지저분한 폴더에서 시작하기, 도는 실행 뒤에 줄 서기는 [이어받기와 줄 서기](autonomous-handover.md)에 있다.

## 사람이 정할 작업 빼기 (T-110, T-192, `scripts/lib/auto/person-decides.mjs`)

`prepare`는 사람이 정할 작업을 목록에서 빼고, 시작 화면에 번호, 제목, 이유를 한 줄씩 보인다. 남는 작업이 없으면 앞서 준비한 화면도 지우고 거절한다. 무엇이 사람이 정할 작업인지는 [정책](../policy/autonomous-merge.md)에 있다.

- 판단은 모델이 쓰는 작업 파일이 아니라 `TASKS.md`와 기능의 `intent.md`로 한다. 이 폴더의 것과 이 컴퓨터가 마지막으로 받은 origin/main의 것을 하나로 합쳐 본다: 한쪽에만 있는 표시도 세고(하던 브랜치를 이어받는 작업의 예외는 [이어받기와 줄 서기](autonomous-handover.md)), `depends`는 한쪽에서 다른 쪽으로도 이어진다. 시작 화면의 `prepare`는 origin에 새로 묻지 않으므로, main에 올린 결정은 이 컴퓨터에 받아야(`git pull`) 보인다. 작업 파일로 예외를 두는 길은 없다.
- 확인이 남았다는 것은 `<!-- pmx:hard-decisions -->` 절의 정해진 말로만 안다: `확인: 아직`, `confirmed: not yet`, `确认：尚未`. `pmx-plan`의 틀이 이 말로 시작한다. 백틱 안에 적은 말은 규칙을 설명하는 것으로 보고 세지 않는다.
- `depends`는 끝나지 않은 작업만 따라간다. 두 쪽 모두에서 끝난 작업은 목록에 있어도 거기서 멈춘다. `after`가 뺀 작업을 가리키면 그 번호만 지운다.
- 작업 파일의 `depends`에 번호와 다른 글이 함께 있으면(`T-2 (database)`) `planOf`가 번호만 골라 목록에 있는 꼴로 남긴다(`neededBy`). 글에 든 번호는 모두 세고 자기 번호는 뺀다. 순서(`order.mjs`)는 번호를 글자 그대로 견주므로, 고르지 않으면 앞 작업을 기다리지 않는다.
- 줄바꿈은 LF, CRLF, CR을 모두 읽는다(`task-records.mjs`의 `parseTaskLines`, `intent.md`는 `person-decides.mjs`).
- `TASKS.md`에 없는 번호이거나 번호가 없는 작업만 번호 칸과 제목에 든 `T-` 번호, `TASKS.md`와 같은 제목으로 찾는다. 앞의 꼬리표, 대소문자, 띄어쓰기, 보이지 않는 문자, 끝의 마침표는 보지 않는다(`words.mjs`의 `sameTask`). 번호 칸이 비었고 제목 앞(`T-` 번호 뒤 포함)에 `[decision]`이 있으면 그것만으로 뺀다.
- 도는 중에 리더가 `add-task`로 더하는 작업도 같은 함수로 본다(`main.mjs`의 `notForLeader`). 제목만 있으므로, 결정을 말하기만 한 제목("T-2가 남긴 로그 정리")도 T-2가 끝나지 않았으면 거절한다. 거절하면 더하지 않고, 이유와 할 일(progress.md의 `확인 못 함:` 줄, 꼭 필요하면 BLOCKED)을 리더에게 알리고, 실행의 `log.jsonl`에 `task-not-added`로 남긴다. 더할 수 있는 3개를 다 썼어도 이 판단이 먼저다. origin/main이 이 컴퓨터에 없으면 알 수 없으므로 더하지 않는다.
- 잡지 못하는 것: 확인을 아예 적지 않은 결정, `TASKS.md`에 `feature`가 없는 작업의 기획, `TASKS.md`에서 찾을 수 없게 적었거나 보통 작업의 번호에 결정 작업의 제목을 단 작업(제목은 화면에 보임), 제목을 전혀 다른 말로 적은 `add-task`. `add-task`의 판단은 리더 폴더의 명령이 하고 실행기는 다시 보지 않으므로 실수를 막는 겹이다. 표시를 지우거나 확인을 적은 것이 사람인지도 알 수 없다.

## main 보호 규칙 (T-144, `docs/adr/0033`)

GitHub의 규칙이 없어도 시작한다. `ci.mjs`의 `branchRules`가 규칙을 묻는 두 API의 답을 함께 읽고, `check`(`ruleItems`), 시작 화면(`ruleNotes`), 시작 로그(`main-protection`)가 그것을 쓴다.

| GitHub의 답 | `why` | 준비 확인 |
|---|---|---|
| 한쪽에라도 있음 | | ✓ |
| 규칙은 있지만 그것이 없음 | `partial` | `?`, 무엇이 빠졌는지 |
| 404 `Branch not protected` | `none` | `?`, [`scripts/pmx-config github`](github-setup.md)와, 붙여 넣을 명령(`protectionBody`: `pmx-init --github`와 같은 규칙, main에 있는 검사만) |
| 403 `Upgrade to GitHub` | `plan` | `?`, 이 요금제로는 걸 수 없음 |
| 그 밖 | `unread` | `?`, GitHub가 한 말 |

- 사람의 PR 승인이 필수이면 ✗다. 한쪽이라도 읽지 못했으면 필수가 아니라고 하지 않고 `?`다.
- 규칙은 저장소의 기본 브랜치가 아니라 실행기가 머지하는 `main`(`MERGED_INTO`)의 것을 묻는다.
- 기본 브랜치 이름이 비어 있으면 아직 push하지 않은 저장소다: ✗ 한 줄만 내고 규칙은 묻지 않는다.
- PR 필수 규칙이 없거나 모르면 시작 화면의 "알아 둘 것"에 나온다: main에 바로 올리는 것은 이 컴퓨터의 guard, git hook, [로그인 없는 git](autonomous-sessions.md)만 막는다.
- 실행기가 머지하지 않은 커밋(`run.others`, `othersOnMain`)은 보고서의 문제 칸에 번호와 제목으로 나온다. 사람이 그사이 머지한 것도 나온다(만드는 중이던 PR이면 [그 작업의 문제 칸](autonomous-merge-gate.md)에도). 머지한 뒤 GitHub의 답을 받지 못한 PR이 있으면 그 가운데 있을 수 있다고 번호를 함께 적는다. 끝나기 전에 main을 한 번 더 받아 온다.
- `.githooks/pre-push`는 `PMX_AUTO_RUN`이 있으면 `git` 설정을 보지 않고 main과 dev를 막는다. 리더가 자기 작업 폴더의 hook을 고칠 수 있으므로 실수를 막는 겹일 뿐이다.

## 끝을 알리기 (2026-12-21 사용자 결정)

실행이 끝나거나 멈추면 두 곳에서 알리고, 보고서는 GitHub 이슈에 있다.

- 컴퓨터 알림: 실행기가 끝에서 한 번 띄운다(`scripts/lib/auto/notify.mjs`, macOS `osascript`, Windows PowerShell, 다른 곳은 없음). 완료·보류·정지·오류·시작 못 함 모두이고, 사람이 `/pmx-auto stop`으로 멈춘 것만 뺀다(`scripts/pmx-auto stop`은 에이전트도 부를 수 있어 알린다). 글은 인자나 환경 변수로 넘긴다. 20초 안에 끝나지 않거나 실패해도 실행 결과는 그대로다.
- 그 창: 모델이 `scripts/pmx-auto watch --wait`를 백그라운드로 함께 돌린다. 끝날 때까지 아무것도 내지 않고, 끝나면 요약을 내어 모델을 깨운다(진행을 보이는 Monitor는 30분마다 끊기므로 끝을 맡기지 않는다).
- 보고서 이슈: 실행마다 하나이고 작업이 끝날 때마다 고친다(`report.mjs`의 `publish`). 글 끝에 실행 번호의 표시(`<!-- pmx-auto <실행> -->`)가 있다. 이슈를 만들던 `gh`가 답 없이 끊기면(`run.issueAsked`) 다음 보고 때 이 로그인이 만든 최근 이슈 300개에서 그 표시를 찾아 쓴다. 없거나 찾는 물음에도 답이 없으면 새로 만들지 않고 다음 보고 때 다시 찾는다: 처음 청한 것이 늦게 생기면 이슈가 둘이 된다. 끊긴 지 10분(`ISSUE_MS`)이 지났는데도 없을 때만 새로 만든다. GitHub는 요청을 10초 뒤 스스로 끝내므로 그 뒤에 생길 수 없다고 본다. 그 전에 실행이 끝나면 보고서는 이 컴퓨터에만 있고 까닭이 로그에 남는다(T-123).
- 창을 새로 열 때(SessionStart, 압축 뒤 제외): 도는 실행은 지켜보라고 모델에게, 끊긴 실행과 못 본 요약은 사람에게도 바로 보인다.
- 끊김: `run.json`이 running인데 실행기가 없으면(컴퓨터 꺼짐) status·watch·창 열기가 끊겼다는 말과 `/pmx-auto resume`을 보인다. 부팅 전에 마지막으로 저장된 실행은 같은 pid가 있어도 없는 것으로 본다(`runAlive`).
- hook은 띄운 실행기의 pid를 `start.json`에 적는다. 그 실행기가 `run.json`을 맡기 전이면 watch는 옛 실행의 끝을 보이지 않고 기다리고, 맡지 못하고 죽으면 시작하지 못했다는 말과 이유를 낸다. 맡기 전에 다시 친 `resume`은 실행기를 더 띄우지 않는다(status는 "시작하는 중").

## 켜는 질문 (T-145, `docs/adr/0054`)

`git.autoMerge`가 꺼져 있으면 `/pmx-auto`는 시작하지 않고 `scripts/pmx-config auto`를 치라고 알린다. 그 명령은 "AI가 어디까지 해도 될까요?" 질문에 마지막 단계를 미리 골라 둔 것이고, 단계와 값의 표는 `docs/pmaster/configuration.ko.md`에 있다.

- 창에서 바로 켜지 않는다. 꺼져 있을 때는 AI가 조종하는 창을 사람의 창과 가를 수 없고, 켜도 main에 머지되기 전에는 시작하지 못한다.
- 사람만 바꾼다: 명령과 새 프로젝트의 설정 화면(`scripts/pmx-init`)은 `CLAUDECODE`가 있거나(`git-config.mjs`의 `isAgentSession`) 터미널이 아니면 거절하고, guard는 AI가 그것을 실행하거나 tmux 같은 도구로 다른 창에 치는 것을 `git.autoMerge`와 상관없이 막는다(`guard.mjs` checkAuto). 답 파일의 `aiLevel`은 `auto`를 받지 않는다.
- `dev`에 합치는 프로젝트에는 다른 글이 나온다(`hook.offDev`): 그 단계를 고를 수 없고, 쓰려면 `git.mergeInto`를 먼저 `main`으로 바꿔야 한다.

## 글의 언어

PR 본문: 리더가 프로젝트의 PR 템플릿을 채워 `.pmaster/pr/<작업>.md`에 두면 실행기(`Runner.pullRequest`, `taskPr`)가 그 글과 짧은 안내로 PR을 열고, 고친 뒤 글이 바뀌면 PR도 바꾼다. 글이 없거나 `scripts/lib/pr-body.mjs`의 검사에 걸리거나, 비공개로 확인되지 않은 저장소에서 보안 내용이 있는 작업(`detail`, `toldSecurity`)이면 짧은 안내만 쓰고 이유를 `log.jsonl`에 `pr-text`로 남긴다. 작업을 막지는 않는다.

사람에게 보이는 글(시작 화면, 준비 확인, hook의 답, 진행 줄, 보류 이유, PR 본문, 보고서, `scripts/pmx-config`의 `ai`·`auto`·`github`가 묻고 답하는 글)은 `scripts/lib/auto/text.mjs`의 ko·en·zh 표에서 `docsLanguage`로 고른다. 없거나 모르는 값이면 en이다.

- 시작 화면은 `prepare`가 질문·칸 이름·선택지까지 모두 출력하고 그 언어를 `pending.json`에 적는다. hook은 그 언어의 질문과 시작 선택지 짝만, 화면이 준비된 글과 같을 때 승인으로 받는다(위 "시작 승인").
- 실행의 언어는 승인에서 `run.json`의 `lang`으로 이어져 끝까지 같다. 그 실행을 말하는 글은 설정이 바뀌어도 실행의 언어다. `lang`이 없는 옛 실행은 지금 설정을 쓴다.
- 번역하지 않는 것: 머지 관문의 이유와 `over N hours of work`, git이나 `gh`가 실패한 까닭(`push failed: …`, `worktree: …`, `merge refused: …`, `merge not confirmed: …`, `pull request not confirmed: …`, `git could not list the changed files`), 리더 모델만 읽는 글(영어).
- 기록 표시: 리더는 progress.md와 결정 기록에 정한 쪽을 실행의 언어로 적는다. ko `자율 작업`, en `autonomous work`, zh `自主工作`(글 표의 `runner.author`)이고 `(by …)`, `approved: … by …`, `Status: accepted by … (not reviewed by a person)`의 꼴은 세 언어가 같다(`scripts/review`와 상태 계산이 읽음). 실행기는 언어와 상관없이 세 이름을 모두 읽는다: `- <날짜> decision:`으로 시작하고 표시로 끝나는 줄만 보고서의 "AI가 정한 것"에 넣고(전각 괄호·쌍점, `——`도 받음), 확인 못 한 줄에서는 표시를 뗀다. 이미 적힌 기록이 있으므로 이름을 바꿔도 옛 이름은 계속 읽어야 한다.
- 검증하지 못한 것의 표시: 리더는 progress.md에 ko `확인 못 함:`, en `not checked:`, zh `未确认：`로 적고 실행기는 셋을 모두 읽는다. 뒤의 둘은 `- <날짜> not checked: …`처럼 줄머리에서만 읽는다(`NOT VERIFIED` 판정 줄과 섞이지 않게).

## 한계

- 말로 맡기기는 Claude Code의 대화 기록에 기댄다. 공식 문서에 없는 모양이라 바뀌면 멈춘다(시작하지 않고 `/pmx-auto`를 쓰라고 알림). guard는 AI가 기록을 고치는 보통의 길을 막지만, AI가 만든 프로그램이 고치는 것까지는 막지 못한다.
- 뜻은 대화 중인 AI가 읽고, 거절이나 취소면 명령을 부르지 않는다. hook은 낱말만 보고 한 번 더 막는다. 그래서 바라는 점을 말한 문장이나 낱말표에 없는 거절은 AI가 걸러야 하고, 거절이 아닌데 막히는 말도 있다(다시 말하면 됨). 명령이 도는 사이에 온 취소는 AI가 읽지 못한다: 급하면 `/pmx-auto stop`을 친다.
- AI가 tmux 같은 도구로 띄워 조종하는 대화 창은 hook이 사람의 창과 구별하지 못한다. `git.autoMerge`가 켜져 있으면 guard가 그런 명령을 막지만 모든 우회를 막지는 못한다. `pmx-config`를 다른 창에 치는 것도 글로만 알아보므로, 글자를 나눠 보내면 지나간다.
- 시작 화면의 "준비" 줄에 모델이 덧붙인 글과 선택지 설명의 내용은 견주지 않는다(정확한 줄이 같은 화면에 보임). 화면이 준비된 글과 다른 것은 사람이 답한 뒤에야 잡는다.
- 컴퓨터가 갑자기 꺼지면 그때는 알리지 못하고 다음에 창을 열 때 알린다. 창을 새로 열어도 모델은 사람이 첫 입력을 하기 전에는 지켜보기 시작하지 않는다. 사용 한도에 걸린 동안에는 창의 답이 없다(컴퓨터 알림은 온다). macOS 알림은 스크립트 편집기 이름으로 뜨고 알림이 꺼져 있으면 보이지 않는다. Windows 알림은 실제로 띄워 보지 않았다.
- 시작하지 않았다는 안내 뒤 사람이 새로 입력하면 요청 번호가 바뀌어, 그 뒤의 [시작]은 시작하지 않고 까닭을 알린다. `/pmx-auto <범위>`를 다시 쳐야 한다.
- main에서 제목만 고친 작업도, 폴더의 옛 제목을 대화에서 말하면 다른 작업으로 보고 뺀다. 까닭에 main의 제목이 나오므로 폴더를 새로 받고 다시 맡기면 된다.
- 대화의 제목과 목록의 제목이 다른 것은 낱말로만 안다. AI가 사람이 한 말과 겹치는 낱말 없이 제목을 바꿔 적으면 번호를 따른다. 그래서 스킬은 말한 제목을 그대로 쓰고 모르는 제목은 지어내지 말라고 한다.

## 확인하지 않은 것

- 휴대폰이나 웹에서 보낸 말이 기록에 어떤 출처로 남는지는 보지 못했다. `human`이 아니면 거절한다.
- 끊긴 뒤에 만들어진 이슈를 다시 찾는 것은 가짜 `gh`로만 확인했다. 실제 GitHub의 목록에 얼마나 빨리 나오는지는 보지 않았다.
- en·zh 글은 원어민이 확인하지 않았고, 실제 Claude Code 창에서 모델이 시작 화면을 그대로 옮기는지도 아직 보지 않았다.

보호 규칙 없이 시작하는 것에서 확인하지 않은 것은 [머지 관문](autonomous-merge-gate.md)에 있다.

원본: `docs/topics/autonomous-work.md`(시작 승인, main 보호 규칙, 끝을 알리기, 글의 언어, 알려진 한계. 2026-12-26에 옮김)
