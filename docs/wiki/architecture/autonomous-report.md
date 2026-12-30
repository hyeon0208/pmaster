---
description: 자율 작업의 알림과 보고서: 끝을 알리기, 보고서의 차례와 길이, 실패한 검사와 끝나지 않은 작업, 공개 이슈에 싣지 않는 것, 글의 언어와 PR 본문
paths:
  - scripts/lib/auto/report.mjs
  - scripts/lib/auto/notify.mjs
  - scripts/lib/auto/watch.mjs
  - scripts/lib/auto/text.mjs
  - scripts/lib/auto/state.mjs
  - scripts/lib/auto/check-logs.mjs
  - scripts/lib/auto/ci.mjs
  - scripts/lib/auto/main.mjs
  - scripts/lib/auto/rounds.mjs
  - scripts/lib/auto/prompts.mjs
  - .claude/skills/pmx-auto/**
---
# 자율 작업: 알림과 보고서

실행이 끝나거나 멈추면 사람에게 알리고, 아침에 볼 보고서를 GitHub 이슈와 이 컴퓨터에 남긴다. 시작하는 쪽은 [시작](autonomous-start.md)에 있다.

## 끝을 알리기

- 컴퓨터 알림: 실행기가 끝에서 한 번 띄운다(`notify.mjs`, macOS `osascript`, Windows PowerShell, 다른 곳은 없음). 완료·보류·정지·오류·시작 못 함, 줄 선 작업이 시작하지 않은 것 모두이고, 사람이 `/pmx-auto stop`으로 멈춘 것만 뺀다(`scripts/pmx-auto stop`은 에이전트도 부를 수 있어 알린다). 글은 인자나 환경 변수로 넘긴다. 20초 안에 끝나지 않거나 실패해도, 보고서를 올리지 못했어도 실행 결과는 그대로다.
- 그 창: 모델이 `scripts/pmx-auto watch --wait`를 백그라운드로 함께 돌린다. 끝날 때까지 아무것도 내지 않고, 끝나면 요약을 내어 모델을 깨운다(진행을 보이는 Monitor는 30분마다 끊기므로 끝을 맡기지 않는다). 다음 창에서 요약이 한 번 더 나올 수 있다: 놓치는 것보다 낫다.
- 창을 새로 열 때(SessionStart, 압축 뒤 제외): 도는 실행은 지켜보라고 모델에게, 끊긴 실행과 못 본 요약은 사람에게도 바로 보인다.
- 끊김: `run.json`이 running인데 실행기가 없으면(컴퓨터 꺼짐) status·watch·창 열기가 끊겼다는 말과 `/pmx-auto resume`을 보인다. 부팅 전에 마지막으로 저장된 실행은 같은 pid가 있어도 없는 것으로 본다(`state.mjs`의 `runAlive`).
- 시작하는 중(`pendingStart`): hook은 띄운 실행기의 pid와 시각을 `start.json`에 적는다. 그 실행기가 `run.json`을 맡기 전이면 watch는 옛 실행의 끝을 보이지 않고 기다리고, 맡지 못하고 죽으면 시작하지 못했다는 말과 이유를 낸다. 맡기 전에 다시 친 `resume`은 실행기를 더 띄우지 않는다(status는 "시작하는 중").
  - 그 시각이 앞 실행의 끝(`endedAt`)보다 뒤일 때만 시작하는 중이다. 시작할 것이 없으면 `startNext`가 끝 시각을 그대로 적어 "없음"을 뜻하게 한다.
  - 줄 선 것을 이어서 시작할 때 `Runner.release`는 늘 `endedAt`보다 1밀리초 이상 뒤의 시각을 적는다. 두 시각이 같거나 컴퓨터의 시계가 뒤로 맞춰지면 시작하는 실행기가 보이지 않아 다른 창이 하나 더 띄울 수 있다(T-221).

## 보고서의 차례 (`report.mjs`의 `buildReport`)

개수와 비용 줄, 하실 일, AI가 정한 것, 최종 점검, 작업 표, 말로 맡긴 일, 문제, 작업별 내역, 작은 지적, 되돌리기(T-254). 이슈는 뒤부터 잘리므로 사람이 꼭 볼 것이 앞에 있다. 새 칸은 이 차례에서 자리를 고른다.

- 하실 일(`todos`)은 최대 5줄(`TODOS_SHOWN`)이고, 넘으면 마지막 줄이 나머지 개수를 말한다. 문제 칸에 "다음 할 일"이 있는 문제를 더하면 `todos`에도 넣는다. 사람이 직접 한 것이면 할 일이 없는 문제는 `yours`에 넣어 한 줄로 모은다. 도는 중에는 실행기가 스스로 다시 할 작업을 넣지 않는다. 로그인이 끊기거나 Claude에 닿지 못해 멈춘 실행의 할 일은 멈춘 이유와 같은 문장(`text.mjs`의 `claudeLost`)이다([세션](autonomous-sessions.md)).
- 리더의 `BLOCKED:` 이유는 하실 일에 한 번만 나오고, 거기 자리가 없으면 그 작업의 문제 칸에 나온다. 리더의 첫 글은 그 줄에 사람이 할 일도 적으라고 한다.
- 말로 맡긴 일에는 작업마다 고른 까닭과 뺀 작업이 나온다. 맡긴 문장과 브랜치 이름은 비공개로 확인된 저장소의 이슈와 이 컴퓨터의 보고서에만 있다.
- 확인 못 함과 작은 지적은 개수만 보이고 접는다.
- "완성"은 모든 작업이 머지됐고, main에 열린 치명적 지적이 없고, 최종 점검이 통과했을 때만이다(`isComplete`. 사람이 먼저 머지한 PR은 [머지 관문](autonomous-merge-gate.md)).

## 실패한 검사, CI, 끝나지 않은 작업

- 실패한 고정 검사와 CI의 이름은 보류된 작업, 고치는 중에 실행이 멈춘 작업(끝난 실행에서만, 뒤에 통과했으면 뺌), 최종 점검의 문제 칸에 나온다. 머지된 작업이면 내역에 "머지 전에 실패함"으로 나오고 문제로 세지 않는다. 최종 점검의 첫 실패는 FINAL-FIX의 내역에 남는다. 로그를 남기는 법은 [세션](autonomous-sessions.md)에, CI의 증거를 읽는 법은 [머지 관문](autonomous-merge-gate.md)의 `ciFailure`에 있다.
- CI의 이름은 고정 검사의 이름과 같은 규칙으로, 그것이 실패한 CI 실행의 링크와 함께 나온다(T-080). 링크는 저장한 실행 번호로 만든다. 번호는 이 저장소의 Actions 주소에서만 읽고(주소는 다른 앱도 정할 수 있음), 번호를 모르면 그 커밋의 검사 화면을 가리킨다. 이름을 가져오지 못했으면 그렇게 적고 GitHub 검사의 이름을 싣는다. CI가 끝나기 전에 본 것이면 그렇게 적는다.
- 이름은 브랜치의 코드가 정하는 글이라 코드 표시로 감싸고, 하나에 160자와 10개까지로 줄이고, 이 컴퓨터의 폴더는 `~`로 줄인다.
- 최종 점검의 `audit-run`이 실패하면 찾은 것과 확인하는 명령이 나온다([검토자](autonomous-review.md)의 "최종 점검의 audit").
- 끝나지 않은 작업(T-080): 실행이 멈추거나 실패하면 시작한 작업은 하나씩, 시작하지 않은 작업은 한 항목에 모아 문제 칸에 싣는다. 시작했는지는 상태가 `working`이거나 PR, 커밋, 실패한 검사가 있는지로 본다: main을 고치는 작업을 기다리느라 `todo`로 돌아간 작업도 시작한 것이다. 실패 개수에는 넣지 않는다. 사람이 먼저 머지했거나 머지의 답을 받지 못한 작업은 main에 없다고 하지 않고 PR을 확인하라고 한다.

## 길이와 되돌리기

- 작업마다 마지막 실패만 이름을 600자(`NAMES_SHOWN`)까지 싣는다(T-088). 검사 이름이 테스트 이름보다 먼저이고 이름 중간에서 자르지 않는다. 앞선 실패는 커밋, 판정, 로그 자리만 적는다: 여섯 번이 모두 길면 이슈의 뒷부분이 잘린다. 리더의 글에는 이 제한이 없다.
- 싣지 못한 검사와 테스트는 늘 개수를 적고(전체는 로그 폴더의 `result.json`), 로그를 남기지 못했으면 그렇게 적는다. 통째로 빠진 검사의 테스트는 세지 않는다.
- 되돌리는 법은 main에 들어간 PR이 있을 때 보고서 맨 끝에 한 번만 있다. PR 여러 개로 들어간 작업에만 되돌리는 순서 한 줄이 더 있다. 이슈가 60,000자(`ISSUE_LIMIT`)를 넘으면 이 자리를 먼저 빼고 자르므로 잘려도 남는다(`fitted`). 뒤에 칸을 더하면 이 순서를 지킨다.

## 공개 이슈에 싣지 않는 것

비공개로 확인되지 않은 저장소는 공개로 본다. 이 컴퓨터의 보고서(`.pmaster/auto/<날짜>/report.md`, 같은 날 둘째 실행은 `report-<실행>.md`)에는 모두 있다. 새로 싣는 줄도 이 규칙을 따른다.

- 보안 내용을 받은 작업(`detail`, `toldSecurity`)이 머지되지 않았거나, 머지됐어도 고쳤다고 알 수 없는 보안 지적이 있으면(`mayBeOpen`) 리더의 요약, 정한 것, 확인하지 못한 것, 막힌 이유를 싣지 않고 정한 것이 몇 개인지만 적는다. 판단하는 법은 [머지 관문](autonomous-merge-gate.md)의 "막힘과 보류"에 있다.
- 치명적 보안 지적의 제목은 그 작업이 머지되고 지적이 닫힌 뒤에만 나오고, 치명적이 아닌 것은 나오지 않는다. 있다는 것만 적는다. 그 실행에 보안 내용을 받은 작업이 하나라도 있으면 실패한 검사와 테스트의 이름을 모두 뺀다.
- 비용(T-264, `costLine`)은 금액 없이 이 컴퓨터의 보고서에 있다고만 적는다. 세는 법은 [세션](autonomous-sessions.md)의 "세션의 비용"에 있다.
- 이 컴퓨터의 폴더 이름과 주소에 든 로그인은 제목과 글 전체에서 지운다. 법은 [판정하기](autonomous-judging.md)의 `withoutFolders`에 있다. 길이는 지운 뒤에 줄인다.
- 올리기 전에 비밀 값 검사를 한다. 걸리면 검사와 테스트의 이름만 빼고 한 번 더 만들고(`noNames`), 그래도 걸리면 제목과 까닭만 올린다. 검사할 수 없을 때도 같다.

## 이슈 만들기 (`publish`)

- 실행마다 하나이고 작업이 끝날 때마다 고친다. 글 끝에 실행 번호의 표시(`<!-- pmx-auto <실행> -->`)가 있다.
- 이슈를 만들던 `gh`가 답 없이 끊기면(`run.issueAsked`) 다음 보고 때 이 로그인이 만든 최근 이슈 300개에서 그 표시를 찾아 쓴다. 없거나 찾는 물음에도 답이 없으면 새로 만들지 않고 다음 보고 때 다시 찾는다: 처음 청한 것이 늦게 생기면 이슈가 둘이 된다. 끊긴 지 10분(`ISSUE_MS`)이 지났는데도 없을 때만 새로 만든다. GitHub는 요청을 10초 뒤 스스로 끝내므로 그 뒤에 생길 수 없다고 본다. 그 전에 실행이 끝나면 보고서는 이 컴퓨터에만 있고 까닭이 로그에 남는다(T-123).

## 글의 언어와 PR 본문

사람에게 보이는 글(시작 화면, 준비 확인, hook의 답, 진행 줄, 보류 이유, PR 본문, 보고서, `scripts/pmx-config`의 `ai`·`auto`·`github`가 묻고 답하는 글)은 `text.mjs`의 ko·en·zh 표에서 `docsLanguage`로 고른다. 없거나 모르는 값이면 en이다.

- 실행의 언어는 승인에서 `run.json`의 `lang`으로 이어져 끝까지 같다. 그 실행을 말하는 글은 설정이 바뀌어도 실행의 언어다. `lang`이 없는 옛 실행과, 실행과 상관없는 안내는 지금 설정을 쓴다.
- 번역하지 않는 것: 머지 관문의 이유와 `over N hours of work`, git이나 `gh`가 실패한 까닭(`push failed: …`, `worktree: …`, `merge refused: …`, `merge not confirmed: …`, `pull request not confirmed: …`, `git could not list the changed files`), 리더 모델만 읽는 글(`decide`, `add-task`의 안내 등, 영어).
- 기록 표시: 리더는 progress.md와 결정 기록에 정한 쪽을 실행의 언어로 적는다. ko `자율 작업`, en `autonomous work`, zh `自主工作`(글 표의 `runner.author`)이고 `(by …)`, `approved: … by …`, `Status: accepted by … (not reviewed by a person)`의 꼴은 세 언어가 같다(`scripts/review`와 상태 계산이 읽음). 실행기는 언어와 상관없이 세 이름을 모두 읽는다: `- <날짜> decision:`으로 시작하고 표시로 끝나는 줄만 보고서의 "AI가 정한 것"에 넣고(전각 괄호·쌍점, `——`, 영어 대소문자도 받음), 확인 못 한 줄에서는 표시를 뗀다. 이미 적힌 기록이 있으므로 이름을 바꿔도 옛 이름은 계속 읽어야 한다. `scripts/review`는 전각 괄호가 든 `reviewers:` 줄을 받지 않고 오류로 알린다.
- 검증하지 못한 것의 표시: 리더는 progress.md에 ko `확인 못 함:`, en `not checked:`, zh `未确认：`로 적고 실행기는 셋을 모두 읽는다. 뒤의 둘은 `- <날짜> not checked: …`처럼 줄머리에서만 읽는다(`NOT VERIFIED` 판정 줄과 섞이지 않게).
- PR 본문: 리더가 프로젝트의 PR 템플릿을 채워 `.pmaster/pr/<작업>.md`에 두면 실행기(`Runner.pullRequest`, `taskPr`)가 그 글과 짧은 안내로 PR을 열고, 고친 뒤 글이 바뀌면 PR도 바꾼다. 글이 없거나 `scripts/lib/pr-body.mjs`의 검사에 걸리거나, 비공개로 확인되지 않은 저장소에서 보안 내용이 있는 작업이면 짧은 안내만 쓰고 이유를 `log.jsonl`에 `pr-text`로 남긴다. 작업을 막지는 않는다.

## 한계

- 컴퓨터가 갑자기 꺼지면 그때는 알리지 못하고 다음에 창을 열 때 알린다. 창을 새로 열어도 모델은 사람이 첫 입력을 하기 전에는 지켜보기 시작하지 않는다. 사용 한도에 걸린 동안에는 창의 답이 없다(컴퓨터 알림은 온다). macOS 알림은 스크립트 편집기 이름으로 뜨고 알림이 꺼져 있으면 보이지 않는다.
- 알림을 끄는 설정, 휴대폰과 메일 알림, 리눅스의 화면 알림은 없다.
- 검토를 받기 전에 리더가 쓴 PR 글은 보안 지적을 받아도 다음 커밋을 올릴 때까지 그대로 있다. 지적을 듣기 전에 쓴 글이다. 커밋 메시지는 거르지 않는다.
- main의 CI가 실패했을 때의 테스트 이름은 보고서에 없다([머지 관문](autonomous-merge-gate.md)).

## 확인하지 않은 것

- 보고서의 실패 칸(T-080)과 "하실 일"(T-254)은 가짜 `gh`·`claude`로 만든 글로만 확인했고, 실제 밤샘 실행의 이슈에서는 아직 보지 않았다.
- 끊긴 뒤에 만들어진 이슈를 다시 찾는 것은 가짜 `gh`로만 확인했다. 실제 GitHub의 목록에 얼마나 빨리 나오는지는 보지 않았다.
- Windows 알림은 실제로 띄워 보지 않았다. en·zh 글은 원어민이 확인하지 않았다.

왜 이렇게 했는지는 [시작, 맡기기, 보고에 관한 결정](../decisions/autonomous-start.md), 겪은 일은 [배운 점](../lessons/autonomous-start.md)에 있다.

원본: `docs/topics/autonomous-work.md`(끝을 알리기, 글의 언어, 고정 검사의 로그, 알려진 한계. 2026-12-26에 옮김), `product/features/auto-finish-notice/`, `product/features/auto-language/`, `product/features/auto-author-marker/`, `product/features/failed-checks-report/`, `product/features/report-gaps/`, `product/features/public-report-words/`의 기획서와 검토 기록(커밋 75fe38f0), `product/features/next-start-same-moment/`의 진행 기록
