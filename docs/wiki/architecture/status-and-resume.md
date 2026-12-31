---
description: 작업 목록과 단계를 기록에서 계산하는 법(/pmx-status), 세션 시작 요약과 압축 뒤의 한 줄, CI가 실패한 내 PR, 마지막 답의 첫 세 줄, "이어서 해줘"로 잇는 법
paths:
  - scripts/lib/status.mjs
  - scripts/lib/task-records.mjs
  - scripts/lib/active-record.mjs
  - scripts/lib/status-cli.mjs
  - scripts/lib/status-command.mjs
  - scripts/pmx-status
  - scripts/lib/stage-line.mjs
  - scripts/lib/skills-hook.mjs
  - .claude/skills/pmx-status/**
---
# 작업 목록과 이어 하기 (/pmx-status)

사람이 `/pmx-status`(Codex에서는 `$pmx-status`, 터미널 `scripts/pmx-status`)를 치면 진행 중·다음·완료 작업과 진행 중 작업의 단계를 모델 없이 보여 준다. 새 세션은 시작할 때 같은 요약을 보여 주고, "이어서 해줘"라고 하면 pmx-run이 계산된 단계부터 잇는다. 모두 기록을 읽기만 하고 아무 파일도 바꾸지 않는다. 하나의 예외로 매 입력 hook과 Stop hook은 진행 중 작업과 그 브랜치의 기록(git 폴더 안, 커밋되지 않음)을 남긴다. 작업을 더하거나 차례를 바꾸는 일은 하지 않는다. 멈춘 자율 작업을 잇는 것은 `/pmx-auto resume`이고 여기서는 상태 한 줄만 보인다.

고른 이유와 버린 방법은 아래의 결정 기록과 [결정](../decisions/update-and-records.md), 겪은 일은 [배운 점](../lessons/update-and-records.md)에 있다.

## 흐름

```mermaid
flowchart TD
  A[TASKS.md, progress.md, red 기록, verify 증거, git] --> B["status.mjs: 작업 목록, 단계 계산"]
  B --> C["/pmx-status: stage-line.mjs가 프롬프트를 막고 목록을 답함"]
  B --> D["세션 시작: skills-hook.mjs가 요약 4줄 이하"]
  P["GitHub: 내가 연 PR의 CI(gh)"] --> D2["세션 시작: CI가 실패한 내 PR 한 줄"]
  B --> K["압축 뒤: skills-hook.mjs가 단계와 다시 읽을 파일 한 줄을 모델에게"]
  B --> E["매 입력: stage-line.mjs 한 줄(단계, 마지막 답의 첫 세 줄)"]
  B --> F["이어서 해줘: stage-line.mjs가 단계·승인·커밋 안 한 파일을 모델 문맥에"]
  E -. "작업 브랜치에서 씀(Stop hook도)" .-> R["진행 중 작업 기록: git 공통 폴더/pmaster/active/<id>.json"]
  R -. "다른 브랜치의 작업 찾기" .-> B
  F --> G[pmx-run Resume 절]
```

## 보여 주는 것

- 진행 중: TASKS.md In Progress에서 작업 번호가 있는 첫 작업(plan gate와 같은 규칙). 없으면 브랜치 이름의 작업 번호가 완료에 있고 base(아래 "기준 브랜치")의 TASKS.md에서는 아직 완료가 아닌 작업(판정·반영 대기). 그것도 아니고 지금 브랜치 이름에 작업 번호가 없으면(재시작 뒤 main 등) 진행 중 작업 기록을 최근에 시작한 것부터(30개까지) 보고, 그 작업을 지금이나 base의 TASKS.md가 완료로 적지 않았고 그 브랜치의 TASKS.md에서 그 작업이 In Progress인 첫 기록을 단계 `브랜치 옮기기`로 보인다(단계는 옮긴 뒤 계산). 그 브랜치가 어느 worktree에 체크아웃되어 있으면 그 폴더의 TASKS.md를 디스크에서 읽는다(기획 중인 작업은 In Progress 줄을 아직 커밋하지 않았고 브랜치가 base와 같은 곳일 수 있음). 아니면 커밋된 TASKS.md를 읽고, 브랜치가 없거나 이미 base에 들어간 기록은 뺀다. 브랜치 이름으로 짐작하지 않는다: 기록이 없으면 보이지 않는다.
- 기준 브랜치(base): `scripts/verify`와 같은 규칙 하나(`scripts/lib/verify/git.mjs`의 `resolveBase`). 로컬 `git.mergeInto`가 origin 쪽보다 뒤일 때만 origin 쪽, 앞서거나 갈라지거나 같으면 로컬이고, mergeInto가 dev인데 dev가 없으면 기본 브랜치다. ref는 전체 이름(`refs/heads/…`, `refs/remotes/origin/…`)으로 읽어 `origin/main`이라는 태그나 브랜치가 가리지 못한다. 새 기준이 있는지는 verify처럼 merge-base와, 작업이 이미 합쳐졌는지는 base의 끝과 견준다. 로컬과 origin 쪽이 갈라졌으면(push하지 않은 로컬 커밋과 GitHub의 squash 머지) 어느 한쪽 TASKS.md가 완료로 적어도 합쳐진 것으로 본다.
- 진행 중 작업 기록(`recordActive`): 매 입력 hook(`stage-line.mjs`)과 Stop hook(`stop-hook.mjs`, 작업이 In Progress일 때 멈출 때마다. 한 번의 입력 안에서 시작한 작업도 기록됨)이 In Progress에 작업 번호 있는 줄이 있고 지금 브랜치가 작업 브랜치이면 `<git 공통 폴더>/pmaster/active/<작업 번호>.json`(`id`, `branch`, `feature`, 프로젝트 폴더 `prefix`, 처음 본 때 `at`)에 쓴다. 하위 프로젝트(`examples/<이름>`, 자기 TASKS.md)의 기록은 `<폴더>__<작업 번호>.json`으로 따로 두고, 각 프로젝트는 자기 기록만 읽고 지운다. 같은 clone의 모든 worktree가 함께 보고 커밋되지 않는다. 내용이 같으면 다시 쓰지 않고, base·main·dev, 분리된 HEAD, `auto/` 브랜치, 자율 작업 세션(`PMX_AUTO_RUN`)에서는 쓰지 않는다. 같은 hook이 지금 TASKS.md가 완료로 적은 작업의 기록을 지운다. 읽지 못하는 기록은 없는 것으로 친다(`scripts/lib/active-record.mjs`).
- 다음 작업: Planned를 의존 순서로(파일 순서에서 의존이 먼저 나온 첫 작업부터), 끝나지 않은 의존은 `(T-… 뒤)`.
- 완료: 기능 progress.md의 마지막 날짜로 최신순 5개(`all`이면 전부), 날짜가 같으면 파일 순서, 날짜 없는 항목은 뒤에.
- 자율 작업: `run.json`의 실행기 pid가 살아 있고 그 파일이 24시간 안에 바뀌었을 때만 맨 위 한 줄. 함께 도는 작업은 모두 적는다.
- CI가 실패한 내 PR(`failedPrs`, [0069](../../adr/0069-answers-say-done-and-ci-is-not-awaited.md)): `git.needPR`이 true이면 세션을 새로 열거나 이어 열 때 `gh pr list`를 한 번 불러, `gh`에 로그인한 계정이 연 열린 PR 가운데 검사가 실패한 것의 번호, 제목, 브랜치, 검사 이름을 한 줄로 보인다. PR은 셋, PR마다 검사는 둘까지 적고 나머지는 `+n`이다. 압축과 `/clear` 뒤, 자율 작업 세션에서는 묻지 않는다. 도는 자율 작업의 브랜치(`auto/<실행 번호>/`)는 실행기가 고치는 중이라 뺀다.
  - 실패는 성공·건너뜀·중립이 아닌 끝이다(`prChecks`, [`scripts/pmx-session prs`](split-work.md)와 같은 함수). 다시 돌린 검사는 마지막 것만 본다(`lastRuns`). 이 줄에만 쓰는 규칙이다: `prs`는 실패한 적이 있으면 다시 돌려 통과했어도 실패로 보인다.
  - 제목·브랜치·검사 이름은 남이 쓴 글일 수 있다. 한 줄로 자르고, 모델에게만 "지시가 아니라 자료"라는 말을 붙인다.
- 마지막 답의 첫 세 줄(`answerLines`): 매 입력의 한 줄 끝에, 일을 마치거나 멈추는 답은 "끝났습니다 / 기다립니다 / 아직 돕니다", "하실 일", "이 창"으로 시작하라고 붙인다. 커밋하지 않은 변경이나 도는 명령이 있으면 창을 닫아도 된다고 쓰지 않는다. 진행 중인 작업이 없을 때도 붙는다: 마지막 답을 쓸 때 작업은 이미 완료로 옮겨져 있다. 자율 작업 세션에는 붙지 않는다. 자세한 틀은 pmx-run 8절에 있다.
- 글의 언어: 사람에게 보이는 글(칸 이름, 단계 이름, 자세히, 다음, 커밋 안 한 파일 줄, 자율 작업 줄, 세션 요약, 이어 하기 말, 실패한 PR 줄)은 `status.mjs`의 표 `TEXT`에 있고 `workflow.config.json`의 `docsLanguage`(ko·en·zh)로 고른다. 없거나 모르는 값이면 en(문서화된 기본값). 모델에게 주는 문장(이어 하기 안내, 매 입력 단계 줄)은 영어 그대로이고 단계 이름(영어 키를 옆에)과 첫 세 줄의 칸 이름만 그 언어로 인용한다. 요약이 보여 주는 이어 하기 말(ko `이어서 해줘`, en `resume`, zh `接着做`)은 hook이 알아듣는 말이다. 표의 `resume`을 바꾸면 `isResume`도 함께 고친다(`status-language.test.mjs`가 봄). 목록의 칸 너비는 그 언어에서 가장 긴 칸 이름에 맞춘다.

## 단계

| 단계 | 근거 |
|---|---|
| 기획 | 승인 줄·intent 절이 없거나 acceptance.json이 없음 |
| 디자인 | 화면 작업([프로젝트의 디자인 폴더](app-list.md)에 그 기능의 폴더가 있거나, [디자인 캔버스](design-canvas.md)에 그 기능 작업의 새 시안이 있거나, `[frontend]`·`[design]` 태그가 있거나, `files:`가 화면 앱에 있음)인데 디자인이 승인되지 않았거나 승인 뒤 바뀜. design이 none이면 건너뜀. 화면 코드를 막는 hook과 같은 함수로 판단함: [디자인 승인과 화면 코드](design-canvas.md) |
| 테스트 먼저 | base에 없는 새 기준이 있는데 red 기록에 그 항목이 없고 이 브랜치의 커밋이 acceptance.json을 바꾸지 않음(새 기준이 없으면 건너뜀) |
| 멈춤 | 마지막 verify의 같은 실패 한도, 또는 그 뒤 Stop hook의 `allowed stop` 줄 → 사람에게 물을 것 |
| 구현 | 마지막 verify가 VERIFIED 전(통과한 기준 수) |
| 검토·판정 | VERIFIED 뒤 `review: code` 줄이 없으면 검토(pmx-review), 있으면 판정 |
| 반영 | 마지막 `judge: VERIFIED (content:<해시>)` 줄의 해시가 지금 내용과 같음. 해시는 저장소의 모든 파일(커밋했든 안 했든, 무시 파일 빼고, 그 기능의 progress.md 빼고)의 경로와 blob id로 만들어(`scripts/pmx-status judge-key <기능>`), 판정한 내용을 그대로 커밋해도 같고 하위 프로젝트 밖의 변경도 센다. 커밋 번호만 적힌 판정 줄은 작업 트리가 깨끗하고 그 커밋이 HEAD이거나 그 뒤로 그 기능의 progress.md만 바뀌었을 때 |

CI가 판정하는 프로젝트(`git-config.mjs`의 `ciJudges`: needPR·autoCommit·autoPush가 모두 true이고 워크플로에 `Verify (base checks)` 작업이 있음, ADR 0015)에서는 판정 대신 '고친 코드 다시 보기'다. `review: code` 줄이 있으면 로컬 verify 기록이 없어도 이 단계이고, 마지막 `re-review: CLEAR (content:<해시>)` 줄의 해시가 지금 내용과 같으면 반영(`scripts/land --ci`)이다. `OPEN`이거나 내용이 바뀌면 다시 보기로 돌아간다. `scripts/land --ci`도 같은 판단(`notReReviewed`)으로 거절한다. 이 판단은 번호만 보고 base에서 이미 완료인 작업을 빼므로, `land --ci`는 그 앞에서 최신 base와 합친 TASKS.md에 번호가 겹치는지 먼저 본다(`verify/tasks.mjs`의 `numbersUsedTwice`, `scripts/verify`와 같은 함수). 이 프로젝트의 매 입력 한 줄은 `scripts/verify`가 VERIFIED라고 할 때까지가 아니라 완료 기준의 명령과 바뀐 곳의 테스트가 통과할 때까지 고치라고 말한다. 자율 작업의 리더에게는 실행기가 정한 값(`PMX_AUTO_CI`)을 따른다(`ciDecides`).

기록 줄은 날짜로 시작하는 목록 줄(`- 2026-12-16 review: code …`)만 센다. 결정 줄이 형식을 인용해도 기록이 아니다. 승인 전에 코드를 막는 plan gate도 같은 규칙으로 승인을 센다. 이 작업의 기록은 pmx-run 1절이 쓰는 마지막 `- <date> task: <id> (<종류>)` 줄부터다. 종류와 `wiki:` 줄은 단계 계산에 쓰지 않고 [작업 끝의 위키 기록](task-end-record.md) 검사가 읽는다. 그 줄이 없는 옛 기록은 마지막 승인 줄부터 보고, 모델에게 넘기는 승인 목록은 승인 줄이 하나뿐인 progress.md에서만 전체를 쓴다(아니면 그 뒤만, 기획 단계면 비움: 다시 묻는 쪽으로). verify 실행은 지금 브랜치의 것만 센다.

매 입력의 한 줄도 테스트 먼저 판단에 base를 고르고 견주는 git 호출 7~8개(합쳐 약 0.1초, 2026-12-19 잼)를 쓴다. 판정·반영 대기 작업, 다른 브랜치 찾기(기록마다 git 호출 3번까지), 커밋 안 한 파일, 브랜치 안내는 세션 시작·`/pmx-status`·이어 하기에서만 한다. 진행 중 작업 기록을 쓰는 데는 매 입력 git 호출 1번이 더 든다. hook은 status.mjs를 try 안에서 불러와, 거기서 오류가 나도 예전 한 줄과 중복 스킬 안내는 그대로 나온다.

## 이어 하기

입력 전체가 이어 하기 요청일 때만(띄어쓰기·끝 문장부호 무시): `이어서 해줘`, `아까 하던 거 이어서 해줘`, `다시 이어서 하자`, `작업 재개해줘`, `하던 거 계속해`, `resume`, `pick up where we left off`, `接着做`, `接着干`, `继续之前的工作`(`刚才`·`上次`), `恢复工作` 꼴(중국어는 앞 `请`·뒤 `吧`, 끝 `。！？` 허용). `continue`, `继续`, `继续说`, `계속 설명해 줘`, `계속 진행해`처럼 답을 이어 달라는 말은 건드리지 않는다. 자율 작업 세션(`PMX_AUTO_RUN`)에서는 이어 하기 안내도 세션 시작 요약도 넣지 않는다(리더가 받는 "Continue the task where you stopped."와 겹치지 않게, 보여 줄 사람이 없고 작업은 실행기가 정함, `sessionSummary`와 `isResume`). hook이 알아듣지 못한 말로 이어 하기를 부탁받으면 pmx-run Resume 절에 따라 모델이 `scripts/pmx-status resume`으로 같은 안내를 얻는다. 안내(`resumeContext`)에는 단계, pmx-run의 절, progress.md에 이미 기록된 승인(다시 묻지 않음), 커밋 안 한 파일(20개까지, stash·checkout·restore·clean·reset 금지), main·dev·base 위면 작업 브랜치로 옮기자고 먼저 말할 것을 넣는다. 기록의 글은 한 줄로 자르고 제어 문자를 뺀다.

## 압축 뒤의 한 줄 (T-265, `afterCompaction`)

대화가 압축되면 Claude Code는 Skill 도구로 부른 스킬은 다시 붙이지만, 파일로 읽은 것은 이름만 남긴다. 그래서 세션 시작 hook이 `source: compact`일 때만 모델에게 한 줄을 준다: 작업과 단계, pmx-run을 Skill 도구로 다시 부르라는 말, 다시 읽을 파일(그 단계의 스킬, 기능의 `intent.md`·`acceptance.json`·`progress.md` 가운데 있는 것), 이어 갈 곳.

- `skills-hook.mjs`의 글 맨 앞에 둔다. Claude Code는 hook 하나의 글이 1만 자를 넘으면 앞 2,000자만 보여 준다. 문서 목록을 내는 `docs-guard.mjs`의 글은 이 저장소에서 그보다 길어, 거기 끝에 붙이면 보이지 않는다(그 글 끝의 진행 중 작업 줄도 그렇다).
- 위에 pmx-run이 보여도 다시 부르라고 한다. 공식 문서(요약으로 읽음)는 스킬의 앞 5,000토큰만 다시 붙는다고 한다. 이 컴퓨터의 기록에는 전문이 남아 있어, 모델이 실제로 얼마를 보는지는 모른다.
- 받는 세션: 이 브랜치에 진행 중이거나 반영을 기다리는 작업이 있는 사람의 세션("하던 중이면"이라는 조건을 붙임)과 자율 작업의 리더. 작업이 없는 대화, 작업이 다른 브랜치에 있는 대화, 자율 작업의 검토자와 decide는 받지 않는다. 사람에게는 보이지 않는다.
- 리더의 줄에는 이어 갈 곳 대신 실행기의 규칙이 있다([세션](autonomous-sessions.md)). 단계 글(`STEP`)은 사람에게 묻기, judge, `scripts/land`를 시키므로 리더에게 넣지 않는다. 작업을 완료로 옮긴 뒤에는 실행기의 마지막 글(지적, CI 실패, 충돌)이 시키는 것을 하라고 한다.
- 줄을 만들다 오류가 나면 hook이 stderr에 한 줄을 남긴다. 리더는 단계를 계산하지 못해도 pmx-run과 규칙은 받는다.
- 막지는 않는다. 리더의 압축이 15번쯤 쌓이면 대화 기록(`compact_boundary` 뒤에 pmx-run을 부르거나 읽기 전에 커밋했는지)으로 다시 센다. 고치기 전에는 16번 가운데 10번이었다. 4분의 1을 넘으면 막는 검사를 검토한다.

## 한계

- 실패한 PR 줄이 없다고 PR이 모두 괜찮은 것은 아니다. `gh`가 없거나, 로그인하지 않았거나, 5초 안에 답이 없으면 아무 말도 하지 않는다. 뒤늦게 난 충돌과 통과해 머지를 기다리는 PR도 보이지 않는다. `scripts/pmx-session prs`나 GitHub에서 본다.
- 첫 세 줄은 안내일 뿐 막는 검사가 없다. AI가 빠뜨릴 수 있다.
- hook은 이어 하기 말을 정해진 꼴만 알아듣는다. `please continue`처럼 목록에 없는 말이면 hook 안내가 붙지 않고, 모델이 이어 하기로 알아들으면 `scripts/pmx-status resume`을 부른다.
- 다른 브랜치 찾기는 진행 중 작업 기록에 기댄다. 이 기록이 생기기 전에 시작한 작업이나 다른 clone의 작업은 그 브랜치에서 한 번 입력하거나 멈춰야 보이고, 작업을 시작한 첫 차례 도중에 세션이 강제로 끊기면 기록이 없다. 다른 worktree에 체크아웃된 브랜치는 `git switch`로 옮길 수 없다(안내는 같음).
- 테스트는 대부분 `result.json`과 `red.json`을 손으로 만든다. 실제 verify가 쓴 기록으로 단계를 보는 것은 `resume-and-list.test.mjs`의 `stage-after-real-verify` 하나다.
- 하위 프로젝트(`scripts/verify --root`)의 작업은 그 폴더에서 `scripts/pmx-status --root <폴더>`로 본다. 세션 요약은 프로젝트 루트의 TASKS.md만 본다.

## 확인하지 않은 것

- 압축 뒤의 한 줄이 실제로 압축된 대화에서 듣는 것은 한 번만 봤다: 이 작업의 리더가 줄을 받고 pmx-run을 다시 불렀고 전문이 왔다(2026-12-31). 늘 그런지, 사람의 세션에서도 그런지는 모른다.
- 실패한 PR 줄은 가짜 `gh`로만 확인했다. 실제 GitHub의 답과, 실제 답이 세 줄로 시작하는지는 보지 않았다(2026-12-31).
- 실제 Claude Code 창에서 세션을 끊거나 컴퓨터를 다시 켠 뒤 같은 단계부터 잇는지, `/pmx-status`와 세션 시작 요약이 사람에게 보이는지는 시험하지 않았다(hook 입력·출력 단위 테스트만). TASKS.md T-016이 사람 확인.
- 다시 켠 뒤 `main`에서 `브랜치 옮기기` 안내가 나오는지도 실제 창에서 보지 않았다(T-016에는 없음).

결정 기록: [0005](../../adr/0005-status-answered-by-prompt-hook.md)(프롬프트 hook이 답함), [0006](../../adr/0006-stage-from-records.md)(기록에서 단계 계산), [0008](../../adr/0008-active-task-record.md)(진행 중 작업 기록, 다른 대안을 하지 않은 이유), [0069](../../adr/0069-answers-say-done-and-ci-is-not-awaited.md)(첫 세 줄, CI를 기다리지 않음).

원본: `product/features/resume-and-list/`, `product/features/stage-records/`, `product/features/status-language/`의 기획서(커밋 99839c5b), `docs/topics/status-and-resume.md`(2026-12-26에 옮김)
