---
description: Read when changing autonomous work (/pmx-auto): the runner, its merge gate, reviewers, frozen tools, hooks or report.
paths:
  - scripts/lib/auto/**
  - scripts/lib/review/**
  - scripts/pmx-auto
  - .claude/skills/pmx-auto/**
---
# 자율 작업 (/pmx-auto)

자기 전에 사람이 `/pmx-auto <범위>`를 치고 [시작]을 고르면, Claude 밖에서 도는 실행기가 작업을 하나씩 기획·구현·검토·머지하고 아침에 GitHub 이슈로 보고서를 낸다. `git.autoMerge`(기본 false)가 켜진 저장소에서만 시작한다. 머지까지만 하고 배포는 하지 않는다.

## 흐름

```mermaid
flowchart TD
  A["/pmx-auto 범위 (사람이 친 대화 창)"] --> B[스킬: 작업 목록, scripts/pmx-auto check]
  B --> C{"[시작]"}
  C -->|hook이 승인 기록| D[실행기: 판정 장치 고정, 보고서 이슈]
  D --> E[작업: worktree, 리더 claude -p]
  E --> F[고정 verify·audit] --> G[push, PR, CI]
  G --> H[승인된 범위 안 검토자 1~5명, 커밋별 저장]
  H --> I{머지 판정}
  I -->|통과| J[gh pr merge --match-head-commit, main CI]
  I -->|고칠 것| E
  I -->|같은 문제 3번| K[보류: 초안 PR]
  J --> L{남은 작업}
  K --> L
  L -->|있음| E
  L -->|없음| M[보류 작업 한 번 더, 최종 점검, 보고서, 정리]
```

## 누가 무엇을 하나

| 역할 | 어디서 | 하는 일 | 못 하는 일 |
|---|---|---|---|
| hook `scripts/lib/auto/hook.mjs` | 사람의 대화 창 | `/pmx-auto` 입력과 [시작] 답 기록, 실행기 띄우기, `status`·`stop`·`resume`·`report` 처리(모델을 부르지 않음), 끝난 뒤 요약 한 번 보여 주기(`/pmx-status`로 막힌 입력에서는 건너뜀) |
| 시작한 창 | 사람의 대화 창 | [시작] 뒤 `scripts/pmx-auto watch --follow`로 진행을 한 줄씩 실시간으로 보여 줌(사용자 결정 2026-12-14). 창을 닫아도 작업은 계속되고 `/pmx-auto watch`로 다시 봄 | 작업을 직접 진행 | 화면 없는 세션(`CLAUDE_CODE_ENTRYPOINT=sdk-cli`)과 자율 작업 세션의 입력은 시작으로 받지 않음 |
| 실행기 `scripts/lib/auto/main.mjs` | 따로 도는 Node 프로세스 | worktree, push, PR, 검토자 실행, 머지 판정, 머지, 보고서, 정리 | 되돌리기 PR 머지 |
| 리더 | 실행기가 띄운 `claude -p --permission-mode auto --settings <고정 설정>`(GitHub 로그인 없이) | 기획(결정은 `scripts/pmx-auto decide`, 기획 리뷰는 시작 화면에서 승인된 범위로), 테스트, 구현, 커밋, `add-task`(최대 3개) | push, PR, 머지(guard가 막음), 치명적 지적 닫기 |
| 검토자 | 실행기가 띄운 별도 세션·교차 검토 모델 | 그 커밋 하나를 서로 모르게 검토 | 코드 수정 |

## 머지 판정 (`scripts/lib/auto/gate.mjs`)

하나라도 빠지면 머지하지 않는다: 사람의 [시작] 승인과 같은 실행, 정지 안 됨, 범위 안, main CI 통과, 같은 PR 첫 머지, 고정 복사본 해시 같음, 수용 기준이 처음 판정 때 그대로(main에 있던 항목 포함), 고정 verify VERIFIED·audit PASS가 그 커밋에서, 그 커밋이 최신 main을 포함, 그 커밋의 CI 통과, 그 커밋을 본 검토자가 실행기가 정한 인원 이상(인원 값이 없거나 1~5 밖이면 머지하지 않음), 열린 치명적 지적 0건, `git.autoMerge`를 바꾸지 않음, 되돌리기가 아님.

- 치명적 지적은 다음 회차에서 Claude 검토자가 근거를 대고 "고침" 또는 "문제 아님"이라 하고, 그 회차에 "아직 열림"이 하나도 없을 때만 닫힌다. 리더는 `scripts/pmx-auto decision`으로 이의를 적을 수만 있다.
- 검토자 수와 닫힘은 실행기가 직접 받은 답으로 센다. 저장된 파일은 열린 지적을 남기는 데만 쓴다.
- 검토자(리뷰 하나로 묶기, 2026-12-15 사용자 결정): 사람이 시작 화면에서 승인한 범위(`검토 2-4`, 없으면 `review.reviewers`, 기본 1-5)는 승인 기록에 들어가고 실행기만 읽는다. 실행기는 그 안에서 main과의 전체 diff 크기로 인원을 고르고(아주 작음 1, 작음 2, 보통 3, 큼 4, 큼+화면 5, 범위 밖이면 가까운 끝), 같은 작업의 다음 회차에서 인원은 줄지 않는다. 크기는 `scripts/review`와 같은 함수(`scripts/lib/review/change.mjs`: 기록 파일 빼기, 이름 바뀐 파일은 두 경로)로 재서 같은 변경이 두 흐름에서 같은 인원을 받는다. 승인에 맞는 범위가 없으면(예전 prepare로 만든 승인) 실행기는 시작(run·resume) 때 작업 없이 정지하고 이유를 남긴다. 리더는 pmx-review의 기획 단계를 그 범위로 돌리고(사람에게 물을 것은 decide로), 그 실행의 리더 세션에서 `scripts/review`는 `--reviewers`·progress.md보다 실행기 기록의 승인 범위를 쓴다. 코드 단계는 실행기가 한다. 안전장치 파일이라고 인원을 늘리지 않는다("최소 3명·안전장치 5명" 규칙을 대신함). 모든 관점(문제 찾기, 백지에서 다시, 목표·정책, 규칙·구조, 보안·데이터, 테스트, 화면)을 인원에 나눠 맡기고 자리마다 전문가 페르소나로 본다. 문제 찾기 자리는 늘 Claude(코드 실행, 치명적 지적을 닫을 수 있음), 켜진 교차 검토 모델은 나머지 자리를 앞에서부터 맡고 인원을 넘지 않는다. 배정은 `scripts/lib/review/lineup.mjs`를 평소 리뷰(`scripts/review`)와 같이 쓴다.
- 최종 점검은 함께 동작·목표·보안 세 관점을 3명(범위 밖이면 가까운 끝)에 나눠 맡고, decide 의견자는 PM·시니어 개발자·보안 엔지니어 페르소나다.
- 수용 기준: 작업 브랜치에서 각 acceptance.json을 처음 바꾼 커밋(기준·실패 테스트 커밋)의 것을 처음 판정 때 실행기에 저장한다. 기준이 없으면 머지하지 않는다.
- `resume`: 사람이 실행이 끝난 뒤 `/pmx-auto resume`을 친 기록이 있고(한 번에 한 번), 그때도 `git.autoMerge`가 켜져 있을 때만 실행기가 돈다.

## 시작 승인 (`scripts/lib/auto/hook.mjs` onAnswer)

승인되는 것은 사람이 화면에서 본 것이다. `prepare`는 출력한 화면 글(작업 줄과 이유, 검토자 줄, 알아 둘 것)을 작업 목록·범위와 함께 `pending.json`에 적고, hook은 사람이 답한 질문 글의 모든 줄을 순서·개수까지 그 글과 견준다.

- 공백 차이와 빈 줄은 무시한다. "준비" 줄만 이름 뒤에 `check` 결과를 한 줄로 덧붙일 수 있다.
- 제목·이유·알아 둘 것 등의 줄바꿈과 숨은 문자(제어, 폭 없는, 방향 바꿈)는 `prepare`가 빈칸으로 바꾼다. 화면 글에 있으면 hook은 줄바꿈으로 센다. 그래서 가짜 줄을 만들지 못한다.
- 같은 호출에서 다른 질문을 함께 물었으면 승인하지 않는다.
- 시작을 골랐는데 시작하지 않으면(글이 다름, 다른 언어의 질문, 준비 안 됨, 1시간 지남) 모델에게 이유(다른 줄)를 알리고 사람의 창에도 `systemMessage`로 바로 알린다. `pending.json`은 남아 같은 요청에서 다시 물을 수 있다.

## 글의 언어

사람에게 보이는 글(시작 화면, 준비 확인, hook의 답, 진행 줄, 보류 이유, PR 본문, 보고서, `scripts/pmx-config auto` 소개)은 `scripts/lib/auto/text.mjs`의 ko·en·zh 표에서 `docsLanguage`로 고른다. 없거나 모르는 값이면 en이다. 새 글은 표의 세 언어에 함께 넣는다(표 밖의 한국어와 빠진 칸은 `auto-language.test.mjs`가 잡음).

- 시작 화면은 `prepare`가 질문·칸 이름·선택지까지 모두 출력하고 그 언어를 `pending.json`에 적는다. hook은 그 언어의 질문과 시작 선택지 짝만, 화면이 준비된 글과 같을 때 승인으로 받는다(위 "시작 승인").
- 실행의 언어는 승인에서 `run.json`의 `lang`으로 이어져 끝까지 같다. 그 실행을 말하는 글은 설정이 바뀌어도 실행의 언어다. `lang`이 없는 옛 실행은 지금 설정을 쓴다.
- 번역하지 않는 것: 머지 관문의 이유와 `over N hours of work`(실행기가 글자로 찾음), 리더 모델만 읽는 글(영어), 기록 표시 `(by 자율 작업)`(실행기가 읽고 보고서에서는 뗌).
- 검증하지 못한 것의 표시: 리더는 progress.md에 ko `확인 못 함:`, en `not checked:`, zh `未确认：`로 적고 실행기는 셋을 모두 읽는다. 뒤의 둘은 `- <날짜> not checked: …`처럼 줄머리에서만 읽는다(`NOT VERIFIED` 판정 줄과 섞이지 않게).

## 판정 장치 고정

시작할 때 `scripts/`, hook(명령 경로를 복사본으로 바꿈), `package.json`의 scripts, `workflow.config.json`을 `~/.pmaster/auto/<저장소>/runs/<id>/frozen`에 읽기 전용으로 복사하고 해시를 남긴다. 리더 세션은 프로젝트 hook과 고정 hook이 함께 도는데, 막는 쪽은 고정 hook이 이긴다. Stop hook은 `PMX_AUTO_RUN`이 있으면 고정 복사본만 판정한다. `resume`은 고정 복사본의 실행기로 돈다.

## 상태 파일 (`~/.pmaster/auto/<저장소>/`)

| 파일 | 쓰는 쪽 | 내용 |
|---|---|---|
| `pending.json` | hook, `prepare` | 사람이 친 범위, 작업 목록, 검토자 범위, 출력한 화면 글 |
| `approval.json` | hook | [시작] 승인 |
| `run.json` | 실행기 | 작업 단계, PR, 머지 기록 |
| `stop` | hook(`stop`) | 있으면 새 머지를 막고 5초 안에 세션을 끝냄 |
| `runs/<id>/` | 실행기 | 고정 복사본, 검토 기록, 결정 의견, 로그 |

작업 폴더는 `~/.pmaster/auto-work/`에 둔다. 리더는 그 실행의 자기 작업 폴더 안에서만 보호 경로(scripts/, .claude/ 등)를 고칠 수 있다. guard는 모두 맞을 때만 허락한다: 역할이 리더, `run.json`이 그 실행이고 running, `stop` 없음, 같은 실행의 사람 승인, 그리고 실행기(`auto/main.mjs run|resume`)가 guard 프로세스의 조상(환경 변수만 꾸민 세션은 막힘). 그때도 `workflow.config.json`, `.claude/settings*.json`, `.github/`(CI는 리뷰 전에 저장소 토큰으로 돈다), `.git`과 worktree의 `.git` 포인터, `.pmaster/state`, 검사 증거의 실행 폴더(`.pmaster/evidence`와 그 기능 폴더·실행 폴더, 같은 실패 횟수의 근거. 화면 사진의 `*-drive` 폴더는 제외), git 설정 바꾸기, 작업 폴더 밖을 가리키는 링크(경로는 링크를 푼 실제 위치로 판단), `~/.pmaster/auto`, Claude Code 대화 기록(`~/.claude/projects`, 각 프로젝트의 `memory/`는 제외, 문서 guard의 근거), 사람의 다른 체크아웃(원래 폴더와 worktree)의 보호 경로, 머지·main push·hooksPath는 막는다. 실행기는 자기 git 명령을 모두 git hook과 `core.fsmonitor` 없이 돌리고, 리더 세션 동안 git 설정이 바뀌면 그 작업을 보류하고 실행을 멈추며, 고정 검사와 의존성 설치는 GitHub 로그인 없이 돌린다(리더가 쓴 코드가 실행기 로그인으로 돌지 않게). 막힌 호출(도구, 경로, 이유)과 리더의 `BLOCKED:` 이유는 보류된 작업의 보고서에 나온다. 실행이 끝나면 고정 복사본과 작업 폴더를 지우고 최근 10번의 실행 기록만 남긴다. 정지·실패한 실행은 `resume`을 위해 다음 시작 때까지 둔다.

## 알려진 한계

- AI가 tmux 같은 도구로 띄워 조종하는 대화 창은 hook이 사람의 창과 구별하지 못한다. `git.autoMerge`가 켜져 있으면 guard가 그런 명령을 막지만 `node -e` 같은 우회까지는 막지 못한다.
- 자동 모드는 프롬프트에 적힌 위험한 명령을 막지 않는다. main은 guard와 GitHub 보호 규칙이 지킨다.
- 기능을 없애는 작업의 "검토자 5명이 확인한 삭제 목록" 예외는 아직 없다. 그런 작업은 고정 verify가 테스트 감소로 막아 보류된다.
- 허락된 리더가 `node -e`처럼 guard가 읽지 못하는 방법으로 쓰는 것은 막지 못한다. 대신 그 결과도 고정 검사와 범위 안 검토자를 거쳐야 머지된다.
- 사람이 범위를 1-2처럼 작게 고르면 guard 같은 안전장치 파일을 바꾸는 작업도 그 인원만 보고 머지된다(사람 결정, 보안 관점은 늘 누군가 맡음). 시작 화면은 범위 최소가 3 미만이면 이것을 알린다.
- 시작 화면의 "준비" 줄에 모델이 덧붙인 글과 선택지 설명의 내용은 견주지 않는다(정확한 줄이 같은 화면에 보임). 화면이 준비된 글과 다른 것은 사람이 답한 뒤에야 잡는다.
- 시작하지 않았다는 안내 뒤 사람이 새로 입력하면 요청 번호가 바뀌어, 그 뒤의 [시작]은 안내 없이 무시된다. `/pmx-auto <범위>`를 다시 쳐야 한다.
- en·zh 글은 원어민이 확인하지 않았고, 실제 Claude Code 창에서 모델이 시작 화면을 그대로 옮기는지도 아직 보지 않았다.
- 범위·인원·페르소나의 바뀐 실행기 동작은 단위 테스트로만 확인했고, 실제 밤샘 실행에서는 아직 보지 않았다.
- 리더 세션의 기획 리뷰가 승인 범위를 쓰는 것은 `PMX_AUTO_RUN`을 보고 정한다. 리더가 그 변수를 지우고 `scripts/review`를 부르면 평소 순서(`--reviewers` 먼저)로 돈다. 머지 판정의 인원은 실행기가 따로 정하므로 영향이 없다.
- 작업 목록의 `depends`는 앞 작업이 머지되지 않으면 이 작업이 의미 없을 때만 쓰고, `dependsWhy`(이유)가 없으면 `prepare`가 거절한다. 순서만 필요하면 쓰지 않는다(작업은 하나씩 순서대로 돈다).
- 실행기가 조상인지는 `ps`로 본다. `ps`가 없는 곳(Windows)에서는 허락이 나지 않아 지금처럼 막힌다.
- Windows의 잠자기 막기는 시험하지 않았다. 사용 한도에 실제로 걸렸을 때의 신호도 아직 본 적이 없다.
