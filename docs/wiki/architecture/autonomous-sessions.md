---
description: 자율 작업의 리더와 검토자 세션: 어디에 쓸 수 있나, 언제 끊기나, 의존성 설치, 통과하지 못한 고정 검사의 로그
paths:
  - scripts/lib/auto/claude.mjs
  - scripts/lib/auto/leftovers.mjs
  - scripts/lib/auto/freeze.mjs
  - scripts/lib/auto/check-logs.mjs
  - scripts/lib/auto/main.mjs
  - scripts/lib/auto/rounds.mjs
  - scripts/lib/auto/prompts.mjs
  - scripts/lib/auto/frozen-checks.mjs
  - scripts/lib/auto/runner-git.mjs
---
# 자율 작업: 세션과 작업 폴더

## 권한과 끊기

- 작업 폴더는 `~/.pmaster/auto-work/`에 둔다.
- 리더의 권한: 리더는 그 실행의 자기 작업 폴더 안에서만 보호 경로(scripts/, .claude/ 등)를 고칠 수 있다. guard는 모두 맞을 때만 허락한다: 역할이 리더, `run.json`이 그 실행이고 running, `stop` 없음, 같은 실행의 사람 승인, 그리고 실행기(`auto/main.mjs run|resume`)가 guard 프로세스의 조상(환경 변수만 꾸민 세션은 막힘).
- 허락돼도 막는 것: `workflow.config.json`, `.claude/settings*.json`, `.github/`(CI는 리뷰 전에 저장소 토큰으로 돈다. 이어받은 작업이면 이 셋을 바꾼 커밋은 실행기도 올리지 않음, [이어받기](autonomous-handover.md)), `.git`과 worktree의 `.git` 포인터, `.pmaster/state`, 검사 증거의 실행 폴더(`.pmaster/evidence`와 그 기능 폴더·실행 폴더, 같은 실패 횟수의 근거. 화면 사진의 `*-drive` 폴더는 제외), git 설정 바꾸기, 작업 폴더 밖을 가리키는 링크(경로는 링크를 푼 실제 위치로 판단), `~/.pmaster/auto`, Claude Code 대화 기록(`~/.claude/projects`, 각 프로젝트의 `memory/`는 제외, 문서 guard의 근거), 사람의 다른 체크아웃(원래 폴더와 worktree)의 보호 경로, 머지·main push·hooksPath.
- 끊기: 실행기가 띄우는 `claude`(리더, 검토자, decide)는 자기 프로세스 묶음으로 돌고, 제한 시간(리더 3시간, 검토자 1시간, decide 4분)이나 사람의 정지에 그 묶음과 모든 자손을 SIGTERM, 10초 뒤 SIGKILL로 끊는다(T-048, `claude.mjs`의 `runClaude`). 끊긴 세션은 result 줄을 받았어도 성공이 아니다. `claude`가 끝났는데 남긴 프로세스가 출력을 잡고 있으면 5초 뒤 같이 끊고 결과는 그대로 본다. 끊긴 까닭은 로그에 `leader-cut`으로 남는다.
- AI의 명령이 남긴 것(T-210, `leftovers.mjs`): Claude Code는 AI의 명령마다 프로세스 묶음을 따로 만들므로, 배경에 남긴 서버의 부모가 끝나면 `claude`의 묶음도 자손도 아니다. 그래서 세션이 도는 동안 1초마다 `ps`로 명령의 묶음과 자손을 적어 두고, 세션이 어떻게 끝나든 남은 것을 SIGTERM, 2초 뒤 SIGKILL로 끝낸 다음 결과를 준다. 명령은 `claude`의 바로 아래에서 자기 묶음을 이끌고 `shell-snapshots`의 파일을 읽는 셸로 알아본다. 환경 변수로 찾지 않는다: macOS는 시스템 프로그램(`tail`, `ex`)의 환경을 숨기고, 플러그인이 띄운 공용 서버(claude-mem)도 같은 변수를 갖는다. hook과 MCP 서버가 띄운 것, 그리고 Gradle·Kotlin 데몬과 그 자식은 사람의 다른 창이 함께 쓸 수 있어 건드리지 않는다(데몬을 띄운 `gradlew`가 도는 중에 끊기면, 그때 이어져 있는 데몬은 위의 끊기에서 함께 끝난다). AI의 명령이 띄운 다른 공용 서버는 세션과 함께 끝난다(알고 받아들임). 사람의 대화 창과 Codex의 검토가 띄운 프로세스는 이 방법으로 보지 않는다(Codex는 [자기 묶음째](subscribed-codex.md) 끝냄). 끝낸 개수와 `ps` 실패는 리더면 로그의 `leftovers`에, 검토자면 검토 기록에 남는다(명령의 인자는 비밀 값이 있을 수 있어 적지 않음). 배경 서버는 다음 세션까지 살지 않으므로 이어 하는 세션은 다시 띄운다.
- 글 넘기기(T-127): 실행기는 세션에 주는 글을 명령 인자가 아니라 표준 입력으로 넘긴다(`runClaude`). 운영체제는 인자의 길이를 제한해서(Linux는 하나에 128KB, macOS는 환경 변수까지 합쳐 1MB) 한글이 많은 검토 글이면 세션이 시작하지 못했다. 세션이 글을 다 읽지 않고 끝나 생기는 쓰기 오류는 무시하고, 까닭은 전처럼 출력과 종료 코드로 본다. Claude Code는 표준 입력을 10MB까지 받는다. 검토 글의 diff는 40만 자에서 잘리므로 넘지 않는다. 짧은 글도 같은 길로 넘긴다. 테스트의 가짜 `claude`도 글을 표준 입력에서 읽는다.
- Claude에 닿지 못할 때는 아래 "로그인이 끊기거나 Claude에 닿지 못할 때"에 있다.
- 실행기는 자기 git 명령을 모두 git hook과 `core.fsmonitor` 없이 돌리고, 작업의 코드가 도는 동안 바뀐 git 설정과 hook은 되돌리며([함께 만들기](autonomous-parallel.md). 다른 창의 `git push -u`·`git branch -d`가 바꾸는 추적 설정, 곧 값이 `origin`인 `branch.<이름>.remote`와 `refs/heads/…`인 `branch.<이름>.merge`는 실행기가 쓰지 않으므로 비교에서 뺀다. 다른 branch 설정이나 원격 추가는 되돌린다), 고정 검사와 의존성 설치는 로그인 없이 돌린다(리더가 쓴 코드가 실행기 로그인으로 돌지 않게).
- 로그인 없는 git(T-093, 왜는 `docs/adr/0041`, `claude.mjs`의 `sessionEnv`): 리더, 검토자, decide, 의존성 설치, 고정 검사, 함께 쓰는 폴더에서 도는 실행기의 git에는 `gh` 로그인이 없고, git은 이 컴퓨터의 저장소에만 닿는다. http(s)와 SSH는 fetch도 push도 git이 거절하고(`transport 'https' not allowed`), 로그인 도우미와 비밀번호 묻기도 꺼져 있어 스스로 접속하는 프로그램(git-lfs)이 git에게서 로그인을 받지 못한다. 그런 프로그램이 다른 데서 찾은 로그인까지 막지는 않는다. main은 실행기가 받아 옮긴다. 그래서 guard는 추적 ref를 바꾸는 git 명령을 막을 때 이 세션에는 `git fetch origin`을 권하지 않고 지금 있는 origin/main으로 계속하라고 말한다(T-167). 세션은 `PMX_AUTO_RUN`으로 알아보고, 글을 고르는 데만 쓴다: 무엇을 막는지는 같다. 그냥 `git fetch origin`은 guard가 막지 않는다. origin이 이 컴퓨터의 폴더면 된다. 사람이 정해 둔 `GIT_…` 변수가 이기지 않도록 이 값을 맨 나중에 넣는다: 새 단계의 환경에 무엇을 더하려면 결과에 덮어쓰지 말고 `sessionEnv(process.env, 더할 것)`으로 준다.
- 막힌 호출(도구, 경로, 이유)과 리더의 `BLOCKED:` 이유는 보류된 작업의 보고서에 나온다(이유는 "하실 일"에). 검토자의 호출이 모두 막혀 답을 세지 않았으면 그것도 같은 칸에 나온다([검토자](autonomous-review.md)).
  - 까닭은 공개 이슈와 리더의 글에 실리므로 막힌 명령의 글을 남기지 않는다(T-124, `claude.mjs`의 `blockReason`). 까닭의 글을 그대로 믿는 것은 pmaster의 hook(guard, 문서 guard, 기획 gate)뿐이다. 다른 hook의 글과 제목 꼴이 아닌 자동 모드의 이름표는 명령을 되풀이할 수 있어 정해진 말로 바꾼다.
  - pmaster의 글도 명령에서 온 프로그램, 경로, 설정 이름을 적는다. 그래서 파일 경로가 없는 호출(Bash, Grep 등)에서는 보통 낱말이 아니거나 호출에 있던 낱말을 `…`로 바꾼다(`withoutCall`). 호출에 있어도 남는 것은 `TELLS_NOTHING`에 적어 둔 낱말뿐이다. guard에 새 글을 더했는데 보고서에서 `…`가 많으면 그 목록에 흔한 낱말을 더한다. 값이나 이름이 될 수 있는 낱말은 넣지 않는다.
- 치우기: 실행이 끝나면 고정 복사본과 작업 폴더를 지우고 최근 10번의 실행 기록만 남긴다. 정지·실패한 실행은 `resume`을 위해 다음 시작 때까지 둔다.

## 로그인이 끊기거나 Claude에 닿지 못할 때 (T-262)

실패한 세션이 왜 답을 받지 못했는지는 `claude.mjs`의 `troubleOf`가 정하고, 리더와 검토자(최종 점검도)가 같은 함수(`runWithLimits`)로 쉬고 이어 간다.

| 종류 | 무엇 | 실행기가 하는 일 |
|---|---|---|
| `login` | 로그인이 만료됐거나 없음 | 1분 쉬고 같은 세션을 한 번 더 해 본다. 그사이 그 세션이 답을 받지 못했으면 실행을 멈춘다 |
| `account` | 결제, 계정 정지, 조직의 허락 | 위와 같고, 할 일만 다르게 말한다 |
| `down` | 과부하, 네트워크, 한도가 아닌 429 | 1, 2, 5, 10, 15분, 그다음 30분씩 다섯 번(`REST_MINUTES`) 쉬고 같은 세션을 잇는다. 한 세션에서 합쳐 열 번이다. 끝내 안 되면 멈춘다 |
| 그 밖 | 모르는 오류, 잘못된 요청 | 전처럼 바로 다시 하고 세 번이면 보류한다 |

- 종류는 세션의 마지막 `assistant` 줄에 있는 `error`로 안다. 하위 에이전트의 것은 보지 않는다. 값이 없으면 결과 줄의 상태 번호, `terminal_reason`, 정해진 로그인 오류 글로 본다. 답을 낸 세션에서는 보지 않는다: 검토 글이 로그인 오류를 말할 수 있다.
- 사용 한도와 겹치면 사람만 풀 수 있는 것이 먼저이고, 그다음이 한도(`limitOf`), 그다음이 `down`이다.
- 멈추면(`Runner.claudeLost`) 작업은 하던 상태로 남아 `/pmx-auto resume`이 같은 세션에서 잇는다. 할 일은 멈춘 이유, 컴퓨터 알림, 보고서의 "하실 일"에 같은 문장(`text.mjs`의 `claudeLost`)으로 나온다. 함께 돌던 세션도 끊긴다: 로그인은 이 컴퓨터가 함께 쓴다.
- 한 작업만 보류하는 때: `down`이 끝까지 풀리지 않았는데, 마지막으로 쉬기 시작한 뒤 실행의 어느 세션이든 답을 받았을 때(`answeredAt`. 도는 세션의 답도 도착한 때에 센다). 최종 점검이면 하지 못했다고 적는다.
- 끝까지 쉰 검토자의 자리는 새 검토자로 다시 하지 않고 리더에게 돌려보내지도 않는다. 가장 오래 쉰 자리의 시간을 작업의 4시간에서 뺀다(`ctx.waitedMs`. 사용 한도를 기다린 것도).
- 보류하거나 멈춘 이유에 `claude`의 글을 넣지 않는다: 계정의 이메일이 있을 수 있고 이유는 공개 이슈에 실린다. 로그(`rest`)에도 종류와 시각만 있다.
- 새 단계에서 세션을 띄우면 `runWithLimits`로 띄우고 `gaveUp`을 `claudeLost`에 넘긴다. `decide`는 리더의 명령 안에서 4분만 돌아 쉬지 않는다.

## guard와 실행기

- 자율 작업 세션(리더와 검토자)은 그 실행의 작업 폴더(`auto-work/<저장소>/<실행>`) 안에서 자기 폴더에만 쓴다. 다른 세션의 폴더는 보호 경로만이 아니라 모든 파일이 막히고, 거기서 git은 읽기만 된다(다른 곳에서 그 폴더를 경로나 `GIT_…` 변수로 가리켜도 같음). guard는 git이 아는 목록이 아니라 폴더의 위치로 판단한다(`guard.mjs`의 `runFolder`, `otherSession`): 검토자의 폴더는 그 목록에 없고, 나중에 생기는 폴더도 있다. 읽기와 임시 폴더는 전처럼 열려 있다. 작업 폴더의 자리를 바꾸면(`Runner.workDir`) 이 판단도 함께 바꾼다. guard는 흔히 쓰는 명령의 글을 읽는다. `timeout`, `xargs`, `find -exec` 뒤의 명령도 읽는다(`docs/adr/0043-one-table-of-tools-that-run-a-command.md`). 덜 흔한 꼴이나 스크립트와 다른 프로그램이 스스로 하는 쓰기까지 보지는 못한다(T-121). 그런 쓰기도 판정은 바꾸지 못한다: 커밋을 새로 받아 와 판정한다.
- 도커: 자율 작업 세션은 자기 이름의 컨테이너, 볼륨, 네트워크만 멈추고 지운다([자율 작업과 도커](guard-docker.md)).
- 리더와 검토자 세션에는 고정 hook과 함께 판정하는 커밋의 guard도 돈다. 실행기는 시작할 때의 것이므로 **새 guard가 옛 실행기의 세션에서 돈다**. guard가 실행기에게서 새 값을 받게 하면 그 값이 없을 때도 일할 수 있어야 한다.

## 의존성 설치 (T-077, `scripts/worktree-deps`)

작업 폴더, 검토자 폴더, 고정 검사와 최종 점검의 폴더마다 `scripts/worktree-deps`가 `node_modules`를 넣는다. 30분 제한, 끊는 법, 반쪽 폴더 지우기는 [검사 증명과 의존성 설치](check-proof.md)에 있다. 실행기가 하는 일:

- 끊겨도 계속한다. 끊긴 폴더 이름만 로그(`deps-cut`), 진행 줄, 보고서의 문제 칸(`run.installCuts`)에 적는다. npm의 출력에는 레지스트리 주소나 로그인이 있을 수 있어 적지 않는다. 끊기지 않고 실패한 설치는 말하지 않는다(늘 실패하는 상관없는 폴더).
- 리더에게는 첫 글과 고정 검사가 실패한 글의 끝에 끊긴 폴더와 "환경 문제이니 코드를 고치지 말 것"을 적는다.
- 작업·검토자·최종 점검 폴더의 설치(`installDeps`)는 기다리는 동안 다른 자리의 검토가 계속되고 사람의 정지에 끊긴다. 정지 뒤에는 검토자를 띄우지 않는다. 재개하면 작업 폴더의 설치를 다시 부른다.

## 통과하지 못한 고정 검사의 로그 (T-054, `scripts/lib/auto/check-logs.mjs`)

고정 검사는 임시 폴더에서 돌고 끝나면 지워진다. verify가 VERIFIED가 아니거나(flaky, 판정 없이 끝남 포함) audit이 PASS가 아니면 지우기 전에 증거 폴더 전체와 두 명령의 출력(`verify.txt`, `audit.txt`)을 `runs/<id>/checks/<시각>-<커밋>-…/`에 복사한다. 보통 파일만 복사하고(브랜치의 코드가 둔 링크는 빼고) 폴더는 이 사용자만 연다. 복사하지 못해도 판정은 같고 까닭은 `log.jsonl`의 `problem`에 남는다. 통과하면 남기지 않는다.

- 실패한 테스트 이름은 verify가 정한다: 실패·flaky 줄 밑의 `failed tests: …`와 `result.json`의 `failed`. flaky는 실패한 첫 시도의 이름이고, 두 번 다 실패했으면 두 시도의 이름을 합친다. 합친 목록은 보여 주기만 하고 판정에는 쓰지 않는다. 실패 서명은 같은 보고서에서 읽은 첫 실패한 테스트로 만든다([실패한 테스트의 이름](test-reports.md)). CI에서도 같은 줄이 나온다.
- 리더: 고치라는 글과, 새 세션의 첫 글(보류 뒤 다시 하는 작업, FINAL-FIX)에 이름과 로그 폴더를 받는다. 뒤의 커밋에서 고정 검사가 통과했으면(마지막 기록의 `passedLater`) 첫 글에서 뺀다. CI만으로 판정한 통과는 표시하지 않는다.
- audit이 찾은 것도 실패한 검사의 하나(`audit-run`)로 맨 앞에 남는다(T-080, `failedAudit`): `fail` 줄마다 하나, 돌지 못했으면 마지막에 한 말.
- 보고서에 싣는 법은 [알림과 보고서](autonomous-report.md)에 있다.
- 작업마다 마지막 6번만 두고, 실행 기록이 지워질 때 함께 지워진다. 최종 점검이 가리키는 폴더는 FINAL-FIX가 여러 번 더 실패해도 둔다.

## 한계

- 자동 모드는 프롬프트에 적힌 위험한 명령을 막지 않는다. main은 guard, pre-push, 로그인 없는 git이 지키고, GitHub에 PR 필수 규칙이 있으면 GitHub도 막는다. 로그인을 빼는 것은 세션의 환경 변수로 하므로 그 환경을 물려받지 않는 코드까지 막지는 않는다(운영체제의 격리는 T-166). 실행기가 머지하지 않은 커밋이 main에 들어오면 보고서가 보인다.
- 허락된 리더가 guard가 읽지 못하는 방법으로 쓰는 것은 막지 못한다. 대신 그 결과도 고정 검사와 범위 안 검토자를 거쳐야 머지된다.
- 주간 사용 한도로 실행을 멈추는 것은 리더뿐이다. 검토자가 걸리면 답이 없는 검토로 센다.
- 네트워크가 끊긴 채 멈추면 마지막 상태를 봉인하지 못할 수 있고, 그러면 재개는 그 앞에 봉인한 상태에서 잇는다. 리더가 끝난 뒤 GitHub에 닿지 못하면 전처럼 그 작업을 보류한다([머지 관문](autonomous-merge-gate.md)의 main 읽기).
- 쉬는 동안의 정지는 1분마다 본다.
- 5시간 한도에 걸렸는데 `rate_limit_event`가 오지 않고 글도 `limitOf`가 아는 꼴이 아니면(대화 창의 기록에 "You've hit your 5-hour limit"이 있음) `down`으로 본다. 3시간쯤 쉬다 풀리지 않으면 과부하라는 말로 멈추고, 재개하면 이어진다. `claude -p`에서 그런지는 보지 않았다.
- 설치가 계속 멈추면 회차마다 검토자 폴더에 30분(실패한 자리를 다시 띄우면 한 번 더), 고정 검사에 30분이 든다. 이것은 작업의 4시간 제한에 들어가지만 작업 폴더의 첫 설치 30분은 들어가지 않는다. `scripts/worktree-deps`와 도우미가 함께 SIGKILL되면 npm은 남는다(실행기는 자손까지 찾아 끊음). 가짜 npm으로만 확인했다.
- git 저장소를 의존성으로 새로 받아야 하는 작업은 설치가 실패해 보류될 수 있다. 리더는 무엇이 필요한지 적고 막힘으로 끝낸다. 잠금 파일이 같으면 사람의 폴더에서 복사하므로 그대로다. npm 11의 `npm ci`는 잠금 파일에 있는 공개 GitHub 의존성을 git 없이 받는다(2026-12-26 확인). 비공개 npm 레지스트리(`.npmrc`)도 그대로 쓴다.
- 새 작업 폴더는 로그인 없이 만든다. git-lfs 저장소에서 이 컴퓨터에 없는 큰 파일이 필요하면 그 작업은 보류될 수 있다. `scripts/pmx-auto check`가 미리 알린다.
- 끊긴 세션이 worktree에 git의 `index.lock`을 남길 수 있다. 치우는 코드는 없다.
- 실행기가 조상인지는 `ps`로 본다. `ps`가 없는 곳(Windows)에서는 허락이 나지 않아 지금처럼 막힌다.

## 확인하지 않은 것과 남은 틈

- 제한 시간·정지·남은 프로세스에 claude를 묶음째 끊는 것(T-048, 검토자의 정지는 T-099)은 가짜 `claude`로만 확인했고, 실제 claude가 SIGTERM 뒤 10초 안에 대화 기록을 다 쓰는지는 보지 않았다. AI의 명령이 남긴 것을 끝내는 것(T-210)은 실제 `claude`로 정상 끝과 제한 시간을 확인했다(2026-12-27, macOS). 놓칠 수 있는 것: 1초 안에 끝난 명령이나, 실행기가 답하지 않는 origin을 기다리는 동안 시작하고 끝난 명령이 남긴 것, 묶음을 따로 만들고 부모가 1초 안에 끝난 것, 실행기가 강제로 죽었을 때 돌던 것. Claude Code가 명령의 셸을 띄우는 방법을 바꾸면 알아보지 못해 전처럼 남는다.
- 실행기는 hook이 따로 묶음으로 띄워 터미널의 신호가 오지 않는다. 실행기가 강제로 죽으면 돌던 `claude`는 남는다.
- 글을 표준 입력으로 넘기는 것(T-127)은 실제 `claude`에서 짧은 글로 확인했다(2026-12-26, macOS, `--json-schema`와 `--resume`을 함께 씀). 인자 제한보다 긴 글은 가짜 `claude`로만 확인했다. 세션은 글의 끝을 실행기가 다른 일로 막혀 있지 않을 때 받으므로, 답하지 않는 origin을 기다리는 동안에는 막 시작한 세션도 그만큼 기다릴 수 있다.
- 로그인 없는 git(T-093)은 이 컴퓨터의 임시 서버와 가짜 `ssh`·`gh`·`claude`로 확인했다. 실제 GitHub, macOS 키체인, Windows의 로그인 도우미, git-lfs, 실제 `claude`(플러그인을 git으로 받는 것 포함), 실제 밤샘 실행에서는 보지 않았다.
- Windows의 잠자기 막기는 시험하지 않았다. 사용 한도에 실제로 걸렸을 때의 신호도 아직 본 적이 없다.
- 로그인 오류와 과부하(T-262)는 가짜 `claude`로만 확인했다. 결과 줄의 모양과 글은 2026-12-26에 로그인이 만료된 세션의 기록에서, `error`의 종류는 이 컴퓨터의 대화 기록과 공식 문서에서 가져왔다. 실제 `claude -p`의 출력 줄과 실제로 다시 로그인한 뒤의 재개는 보지 않았다.

원본: `docs/topics/autonomous-work.md`(상태 파일의 작업 폴더, 머지 판정의 세션 규칙, 의존성 설치, 고정 검사의 로그, 알려진 한계. 2026-12-26에 옮김), `product/features/long-prompt/`의 기획서(커밋 4c45bbb2), `product/features/stop-cuts-reviewers/`의 기획서(커밋 62378134), `product/features/frozen-check-logs/`의 기획서와 검토 기록(커밋 ee95272a), `product/features/cut-with-children/`와 `product/features/deps-limit/`의 기획서와 검토 기록(커밋 f3fddf00), `product/features/failed-checks-report/`의 기획서와 검토 기록(커밋 75fe38f0), `product/features/auto-guard/`의 진행 기록, `product/features/claude-unavailable/`의 기획서, `product/features/leader-no-git-login/`, `product/features/fetch-advice-in-session/`, `product/features/session-leftovers/`의 기획서와 검토 기록(커밋 30693d4a)
