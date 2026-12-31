# 동작 방식
<!-- updated: 2026-12-31 -->

언어: [English](how-it-works.md) | 한국어 | [中文](how-it-works.zh.md)

## 흐름

프로젝트는 `scripts/pmx-init`로 시작한다(이미 있는 프로젝트는 `scripts/pmx-init --adopt`로 연결하며, 그 `checks`가 기본 백엔드·프론트엔드 검사를 대신한다). 답은 `pmx-init.answers.json`과 `workflow.config.json`에 들어간다. 모든 변경 요청은 `pmx-run` 스킬을 거친다. `pmx-run`은 작업 종류(기능, 기획만, 버그, 리팩터링)에 맞는 절차를 고르고 `SKILLS.md`에 있는 단계 스킬을 읽는다. 큰 변경은 코드를 쓰기 전에 조각으로 나눈다. 조각 하나는 작업 하나이자 그것만 합쳐도 되는 PR 하나다. `scripts/pmx-session plan`이 조각마다 바꾸는 파일, 동시에 돌릴 수 있는 조각(서로 depends 없음, 같은 파일 없음, 다른 기능), 합치는 순서를 보여 준다. 사람이 병렬과 순차 중에 고르며, 분명히 승인하지 않았거나 `git.autoMerge`가 켜져 있으면 하나씩 한다. 병렬이면 `scripts/pmx-session open`이 병렬 작업마다 worktree와 짧은 인계 파일로 시작하는 새 터미널 세션을 연다. `scripts/pmx-session prs`는 작업들의 열린 PR을 합칠 순서대로 보여 준다: 링크, 바뀌는 내용, 검사 결과, 그 순서인 이유.

## 기획

기능은 코드 전에 `product/features/<slug>/`에서 정해진 순서로 기획한다.

1. 인터뷰(`pmx-interview`)는 누가 쓰는지, 왜, 무엇이 성공인지가 흐릴 때만 한다. 하지 않으면 이유를 한 줄로 밝혀 사람이 뒤집을 수 있게 한다.
2. intent 초안(`intent.md`).
3. grilling(`pmx-grill`): 질문을 라운드로 묶고 질문마다 추천 답을 함께 낸다.
4. 다시 설명(`pmx-restate`): 승인 직전에 항상 계획을 쉬운 말로 다시 설명한다.
5. 의도 확인: 의사결정 목록(데이터, 플랫폼, 비용과 개인정보, 운영, 화면)에서 intent에 답이 없는 항목만 묻는다. intent에는 AI가 혼자 정한 것과, 되돌리기 어려운 결정마다 선택지·이유·바꿀 때 비용을 적는다.
6. 한 장 승인: `intent.md` 맨 위 요약과 `acceptance.json`(3~10개 항목, 항목마다 증명하는 명령)을 함께 승인받는다.

큰 변경(백엔드와 프론트엔드를 함께 바꿈, 새 테이블이나 API, 나눌 수 있는 작업)은 `implementation.md`도 승인받는다. `progress.md`에 승인 줄이 생길 때까지 plan gate가 `product/`, `TASKS.md`, `.pmaster/` 밖의 쓰기를 막는다. 그 뒤 화면이 있는 기능은 디자인을 승인받는다. 그때까지 plan gate가 화면이 있는 앱의 코드를 막고 디자인 폴더는 열어 둔다. 승인 줄에 시안의 지문이 있어, 시안이 바뀌면 새 시안을 승인할 때까지 다시 막는다. 버그, 새 화면이 없는 작은 기능, `design: none`인 프로젝트에는 디자인 단계가 없다.

## Hook

`.claude/settings.json`에 등록되고, 코드는 `scripts/lib/`에 있다.

| 이벤트 | 파일 | 하는 일 | 막는가 |
|---|---|---|---|
| PreToolUse | `guard.mjs` | 보호 경로, 작업 흐름 우회, `git.autoCommit` / `git.autoPush`가 꺼져 있을 때 커밋과 push, 배포 명령. 자율 작업에서는 자기 것이 아닌 것을 멈추거나 지우는 도커 명령도 | 예 |
| PreToolUse | `plan-gate.mjs` | 진행 중인 기능의 승인이 기록되지 않았을 때 `product/` 밖 코드 수정. 디자인이 승인되지 않았거나 승인 뒤 바뀌었을 때 화면이 있는 앱의 코드 수정 | 예 |
| PreToolUse, PostToolUse | `docs-guard.mjs` | 필요한 문서를 이번 세션에 읽지 않았거나(또는 그 뒤 바뀌었으면) 변경을 막는다. 읽었는지는 그 세션의 대화 기록으로 판단한다. 목차의 바탕이 되는 문서를 쓰면 `docs/wiki/index.md`를 다시 만든다 | 예 |
| UserPromptSubmit | `stage-line.mjs` | 기록으로 계산한(`status.mjs`) 진행 중인 작업의 단계와, 마지막 답의 첫 세 줄(끝났는지, 하실 일, 창을 닫아도 되는지) 안내를 담은 한 줄. `/pmx-status`는 직접 답하고(작업 목록, 모델 없이, `docsLanguage`의 글), "이어서 해줘"(또는 "resume", "接着做")에는 이어 갈 단계·기록된 승인·커밋 안 한 파일을 덧붙인다 | `/pmx-status`에 답할 때만 |
| Stop | `stop-hook.mjs` | 작업이 In Progress일 때 `scripts/verify`를 돌리고, 실패하면 멈춤을 `maxIterations`번까지 막는다 | 예 |
| SessionStart | `skills-hook.mjs`, `docs-guard.mjs` | 스킬 구성이 바뀌었으면 중복 스킬을 알리고, 진행 중(또는 반영 대기) 작업과 그 단계·다음 할 일, pull request로 일하는 프로젝트에서는 CI가 실패한 내 pull request(`gh`에 5초까지 묻고, 알 수 없으면 말하지 않음), 대화가 압축된 뒤에는 모델에게 지금 단계와 다시 읽을 스킬·파일, 문서 목록(문서마다 한 줄. 위키는 코드를 고치기 전에 읽어야 하는 페이지만), 질문에는 `pmx-ask`처럼 답하라는 안내를 보여 준다 | 아니오 |

## Codex에서

Codex CLI로 프로젝트를 열면 `.codex/hooks.json`이 같은 검사를 돌린다. `scripts/lib/codex/hook.mjs`가 Codex의 호출(셸, `apply_patch`, MCP)을 guard, plan gate, docs guard에 넘기고, 단계 줄과 Stop hook은 위와 같은 파일이다. 빗금으로 시작하는 명령 대신 `$pmx-run`, `$pmx-status`를 쓴다.

| 무엇 | Codex에서 |
|---|---|
| 검사 켜기 | 사람이 `/hooks`에서 hook을 신뢰한다. `.codex/hooks.json`이 바뀔 때마다 다시 한다. 신뢰하지 않은 hook은 Codex가 말없이 건너뛴다. 그때는 `scripts/verify`와 `scripts/land`가 거절하고, `AGENTS.md`가 AI에게 아무것도 바꾸지 말라고 한다 |
| 보호 파일 수정 | 막는다. Codex는 수정 하나를 사람에게 물을 수 없다. AI가 `.pmaster/patches/`에 패치를 쓰고 사람이 `git apply`를 돌린다 |
| 읽어야 하는 문서 | 세션 기록에 있는 셸 명령의 출력으로 판단한다 |
| 스크립트에서 부른 셸 명령(Codex의 모델 대부분이 도구를 부르는 방식) | AI가 스크립트에 폴더를 값 그대로 적어야 한다. 아니면 막고 어떻게 적는지 알려 준다 |
| 45초 안에 끝나지 않은 검사 | 그 호출을 막음 |
| 글자를 더 받는 셸(`tty`), 셸에 친 `apply_patch`, 셸에서 여는 `.env` 파일 | 막는다 |
| `git commit`, `scripts/verify`, `scripts/review` | Codex의 샌드박스에서는 되지 않아, AI가 밖에서 돌려도 되는지 묻는다 |
| 검토자 | Codex 하위 에이전트. 로그인된 내 Claude는 내가 켠 뒤에만 한 자리를 맡는다(`docs/pmaster/configuration.ko.md`) |
| 없는 것 | `/pmx-auto`, 병렬 세션, `/pmx-start`, `/pmx-adopt`, `/pmx-update` |

자기 `.codex/hooks.json`을 가진 프로젝트는 거기에 pmaster의 hook을 더해야 한다. 그 전에는 Codex에서 pmaster의 검사가 돌지 않는다.

## 스킬

모델이 부를 수 있는 것은 `pmx-run`뿐이다. 단계 스킬은 `disable-model-invocation: true`라 설명이 컨텍스트를 채우지 않는다. 단계가 필요할 때 `pmx-run`이 `.claude/skills/<name>/SKILL.md`를 읽고, 사람은 `/<name>`으로 부를 수 있다. 직접 넣는 스킬은 그 분야 폴더(예: 디자인 폴더의 `.claude/skills/`)에 두며, 그 폴더에서 시작한 세션에서 읽힌다. `npm run check:skills`는 같은 일을 하는 스킬을 알리고 남길 하나를 추천한다.

## 문서

| 문서 | 담는 것 |
|---|---|
| `product/PRODUCT.md` | 제품이 무엇을 하고 어떤 규칙을 따르는지(정책 원본) |
| `product/GLOSSARY.md` | 서비스에서 쓰는 말과 코드 이름. 사람이 확인한 말만 |
| `PLAN.md` | 무엇을 골랐나: 스택, 버전, 호스팅, 한 줄씩 |
| `docs/wiki/<kind>/<name>.md` | 서비스 위키. 주제마다 한 페이지: 정책, 기능, 화면, 구조, 운영, 결정, 배운 점. 프론트매터의 `paths`는 이 페이지를 먼저 읽어야 하는 코드 |
| `docs/topics/<name>.md` | 아직 위키로 옮기지 않은 부분이 지금 어떻게 동작하나(위키가 생기기 전에 만든 프로젝트에만 있음) |
| `docs/adr/NNNN-<title>.md` | 왜 그렇게 골랐나. 고치지 않고 새 기록으로 대체한다 |
| `docs/wiki/index.md` | 모든 페이지와 결정 기록의 자동 목록과, 정책, 용어집, 화면, 기획이 있는 곳(`npm run docs:index`). `/pmx-ask <질문>`이 여기서 찾아 답한다 |
| `docs/raw/` | 위키로 정리하라고 사람이 준 문서의 원본. git에 올리지 않음. `/pmx-wiki <파일이나 글>`(또는 "위키에 정리해줘")은 새 페이지, 바뀔 페이지, 서로 다른 내용을 먼저 보여 주고 승인한 뒤에 쓴다. `/pmx-wiki start`는 이미 있는 서비스의 첫 페이지를 코드와 문서에서 만든다: 목록을 보여 주고 사람이 고른다. `/pmx-wiki check`는 서로 다른 내용, 코드보다 낡았을 수 있는 페이지(`node scripts/lib/wiki-check.mjs`), 끊어진 링크, 페이지가 없는 주제를 보여 준다. 끊어진 링크는 `npm run check:docs`도 실패시킨다 |
| `docs/pmaster/` | pmaster를 쓰는 법. 서비스의 문서와 따로이고, pmaster를 업데이트하면 새로워진다 |
| `TASKS.md` | 다음에 할 일 |
| `product/features/<slug>/progress.md` | 기능 하나의 기록: 시도, 승인, 멈춤 |

pmaster가 만들고 쓰는 모든 문서와 파일(누가 쓰나, 언제 읽나, Git에 들어가나, 언제 지워지나): [documents.ko.md](documents.ko.md).

## 검사와 verify

`scripts/verify`는 판정 하나를 낸다: VERIFIED(종료 코드 0), NOT VERIFIED(1), INCONCLUSIVE(2, 도구 문제, 불안정한 통과, 시간 초과, 견줄 기준 없음). 작업 트리를 기준 브랜치(`git.mergeInto`: `main`, team 모드는 `dev`, 로컬 브랜치가 뒤처졌으면 `origin/` 쪽)의 merge-base와 비교해 다음을 돌린다.

| 무엇 | 실패할 때 |
|---|---|
| 바뀐 경로의 검사(백엔드 테스트, 프론트엔드 검사, 루트 스크립트 테스트, 설정·문서 검사, 레퍼런스 버전, Terraform, 비밀값). `--all`은 모든 검사 | 검사가 실패 |
| 진행 중인 작업의 acceptance 항목(`product/features/<feature>/acceptance.json`) | 항목의 `verify` 명령이 실패 |
| red 검사 | 새 항목이 그것을 추가한 커밋에서 이미 통과. 커밋하지 않을 때(`git.autoCommit` false): 같은 테스트로 실패를 본 앞선 verify 실행 없이 통과(기준과 테스트가 코드보다 먼저) |
| 승인된 기준 | 기준 브랜치에 있던 항목이 바뀌거나 지워짐 |
| `TASKS.md`의 작업 번호 | 이 변경이 번호 하나를 두 번째 작업 줄에 씀. 기준에서 이미 겹쳐 있던 번호는 알리기만 함 |
| 이 변경이 끝낸 작업의 위키 기록 | 기능이나 버그 작업이 `progress.md`에 어느 위키 페이지를 고쳤는지(`wiki: <페이지>, <페이지>`, 있는 페이지이고 이 변경에서 바뀐 것) 또는 왜 고칠 것이 없는지(`wiki: none, <이유>`) 적지 않음. `task:` 줄에 종류가 없으면 알리기만 하고, pmaster의 문서 검사를 켜지 않은 프로젝트는 보지 않음. 이것만 바로 보기: `node scripts/lib/verify/wiki-record.mjs` |
| 테스트 수 | 테스트 파일의 테스트가 기준보다 적거나 건너뛰기가 많음. 글이나 주석 안의 테스트는 세지 않음 |

기준 브랜치와 작업이 함께 가진 커밋이 없으면(이력이 잘린 복제본, 여기에 `main`이나 `dev`가 없음) 커밋한 변경을 견줄 수 없다. 검사는 그대로 돌고 실패가 있으면 NOT VERIFIED지만, 없으면 INCONCLUSIVE이고 보고가 기준을 얻는 법을 알린다: `git fetch --unshallow`, 브랜치를 받거나 만들기, 한 번만이면 `--base <브랜치나 커밋>`. Stop hook과 `scripts/land`에는 그 브랜치가 있어야 한다: origin에서 이름이 다르면 `git remote set-head origin -a`가 어느 브랜치인지 git에 알린다. 커밋이 하나도 없는 저장소만 기준 없이 판정한다. 이때 `scripts/prove-check`도 아무것도 증명하지 않는다.

멈춘 명령은 그것이 띄운 프로세스까지 모두 끊는다. 제한 시간(검사도 acceptance 항목도 40분)이 지났거나, 5분 동안 어느 프로세스도 CPU를 쓰지 않고 출력도 없을 때다. 다시 돌리지 않으며, 보고와 `result.json`과 로그에 그때 남아 있던 프로세스를 적는다. verify가 도는 동안 실행 폴더의 `running.json`에 지금 도는 명령과 시작 시각이 있다(여럿이면 가장 먼저 시작한 것, 나머지 이름은 `others`).

acceptance 항목은 하나씩 차례로 돈다. `workflow.config.json`의 `verify.parallel`에 동시에 돌릴 수를 적으면 여러 개가 함께 돌고, `verify.alone`에 적은 항목은 그때도 혼자 돈다. 판정 방법은 같고, 결과는 파일에 적힌 순서대로 남는다. pmaster 저장소에서는 전체 스크립트 테스트가 방금 통과시킨 테스트만 가리키는 항목은 다시 돌리지 않고 그 결과를 쓴다. 새 항목, 건너뛰거나 없는 테스트, 다른 모양의 명령, `package.json`·`.npmrc`·결과 기록기를 바꾼 변경은 언제나 직접 돌린다.

실패한 테스트의 이름은 테스트 도구가 기계가 읽게 쓴 결과에서 읽어, 보고서와 실패 서명에 파일(또는 클래스)과 이름으로 적는다: node 테스트 실행기, vitest, Playwright, Gradle. 명령마다 빈 폴더 하나를 변수 `PMX_TEST_REPORTS`로 알려 주고, 도구가 바로 그 안에 쓴 JUnit XML(`*.xml`)을 읽은 뒤 지운다. Gradle은 할 일이 없다: 이 명령이 쓴 Gradle의 결과를 그대로 읽는다. 단순한 `node --test …` 완료 기준에는 verify가 리포터를 하나 더 붙인다. 종료 코드와 출력은 그대로다. 보고서가 없으면 출력에서 짐작해 고른다. 새 프로젝트의 vitest와 Playwright 설정에는 이미 있고, 연결한 프로젝트에서는 직접 더한다:

```ts
const reports = process.env.PMX_TEST_REPORTS
// vitest, in "test"
...(reports && { reporters: ['default', ...(process.env.GITHUB_ACTIONS === 'true' ? ['github-actions'] : []), 'junit'], outputFile: { junit: `${reports}/vitest-${Date.now()}.xml` } }),
// Playwright
reporter: [['list'], ...(reports ? [['junit', { outputFile: `${reports}/playwright-${process.pid}.xml` }] as const] : [])],
```

결과와 로그는 `.pmaster/evidence/<feature>/<run>/`에 남는다. 기능마다 최근 실행(5개, `maxSameFailure`가 더 크면 그만큼)과 마지막 통과만 남고, 30일 지난 실행은 지워진다. `scripts/audit-run`은 따로 테스트에서 지워지거나 글이나 주석 안에 들어간 단언, `expect(1).toBe(1)` 같은 빈 검사, 바뀐 보호 경로를 찾는다. CI는 pull request마다 둘을 다시 돌린다.

Stop hook은 verify가 실패하는 동안 agent가 멈추지 못하게 `maxIterations`번까지 막는다(`BLOCKED`로 끝낸 자율 작업 리더는 막지 않는다. 그 작업은 보류되고 머지되지 않는다). CI가 pull request를 판정하는 곳에서는 Stop hook이 verify를 돌리지 않는다. 머지 전에 CI가 전부 돌린다. 가장 최근의 verify가 같은 커밋에서 같은 기준과 견주어 바로 이 내용을 VERIFIED로 판정했으면 hook은 다시 돌리지 않고 멈춤을 허락한다. 그 실행을 누가 어떤 환경 변수로 시작했는지는 보지 않는다. Claude Code는 hook을 20분만 기다리므로(`.claude/settings.json`의 `timeout`), 그 1분 전까지 끝나지 않는 verify는 끝내고 멈춤을 막는다. 그러면 agent가 verify를 배경에서 직접 끝까지 돌리고, 그 VERIFIED가 다음 멈춤에서 인정된다. 같은 실패가 `maxSameFailure`번 연달아 나오면(앞선 실행의 결과로 셈) agent는 멈추고 시도한 것을 `progress.md`에 적는다. 원인을 알 출력이 없는 실패(예: `grep -q`로 출력을 삼킨 명령)는 `<이름>: no output`으로 세고, 그 두 배에서 멈추며, 실수 기록에 줄을 만들지 않는다.

## 반영과 Git 모드

작업마다 `git.mergeInto`에서 작업 브랜치를 만든다. `fast`: 브랜치는 pull request 없이 `main`으로 간다. `team`: pull request로 `dev`에 가고, `main`은 사람이 배포할 때 옮긴다. `custom`: 직접 정한 값. 기본에서 AI는 커밋도 push도 하지 않는다. `scripts/land`가 작업 트리를 검증하고, 사람이 실행할 커밋(기준과 테스트 먼저, 그다음 변경)과 합치기 또는 pull request 명령을 출력한다. AI가 어디까지 하는지(명령만 보여 주기, 커밋, PR까지, 밤샘 자동 병합까지)는 사람이 `scripts/pmx-config ai`의 질문 하나로 정한다. 모드는 `scripts/pmx-init --mode <mode>`로 바꾼다. GitHub에 올리고 `main`의 보호 규칙을 거는 것은 사람이 `scripts/pmx-config github`로 한다.

## Agent와 판정자

판정자: agent가 pull request를 여는 곳(`git.needPR`, `autoCommit`, `autoPush`)에서 워크플로에 `Verify (base checks)` 작업이 있으면 CI가 판정한다. 그 작업은 pull request 자신의 검사와 나란히 기준 브랜치의 `scripts/verify`와 `scripts/audit-run`을 돌린다. 이때 로컬 전체 검사는 없고, 같은 검토자가 고친 코드를 다시 본 뒤 `scripts/land --ci`가 pull request를 연다. AI는 창에서 CI를 기다리지 않는다. 검사가 시작됐고 충돌이 없는지만 보고 기다린다고 말한다. 필수 검사가 아니라서 검사를 정당하게 바꾸는 변경은 사람이 머지할 수 있다. 그 밖의 곳에서는 VERIFIED와 `pmx-review` 단계 뒤, `judge` agent가 변경과 기준 브랜치를 깨끗한 worktree에 꺼내 기준 브랜치의 `scripts/verify`와 `scripts/audit-run`을 돌린다. 작성자의 증거는 믿지 않는다. 커밋하지 않은 작업은 복사해 넣고, 새 기준은 기준과 테스트만으로 다시 돌린다.

리뷰(`pmx-review`, `scripts/review`): 같은 리뷰가 승인 전 계획(따져 묻기 전)과 처음 VERIFIED 뒤의 코드(판정자 전)에 돈다. 검토자 수는 묻지 않는다. 사람이 범위를 말하거나(`검토 2-4`) 설정의 `review.reviewers`에 적으면 그 안에서 작업 크기가 1~5명을 고른다. 정하지 않으면 1명이 보고, 위험한 작업(머지를 정하거나 막는 코드, 로그인, 권한, 결제, 비밀 값, DB)은 2~3명이 본다. 위험한지는 바뀐 파일의 경로나 그 기능 progress.md의 `risky:` 줄로 알고, 사람이 정한 수가 늘 우선이다. 모든 관점(문제 찾기, 백지에서 다시, 목표·정책, 규칙·구조, 보안·데이터, 테스트, 화면이 바뀌면 화면)을 누군가 맡고 검토자마다 전문가 페르소나로 보므로, 인원이 적으면 한 명이 여러 관점을 맡는다. 위험한 작업은 둘째 검토자가 보안부터 보고, 보안은 바깥 모델에 맡기지 않는다. 바깥 모델이 낀 2명짜리 코드 리뷰에서만 보안을 첫째 검토자인 Claude가 함께 본다. 한 명은 "오늘 처음부터 다시 시작한다면"을 주로 보고 대안을 내며, 메인 모델이 이대로 간다·이번에 바꾼다·다음 작업으로 남긴다 중 하나를 고른다. `crossReview.enabled`면 설정한 모델이 gitleaks 검사 뒤 자리를 맡고, 키가 없거나 한도·오류인 모델은 Claude 하위 에이전트가 대신하며 기록에 이유가 남아 검토자가 0명으로 끝나지 않는다. ChatGPT를 구독하는 사람은 자기 Codex에 한 자리를 맡길 수도 있다. `scripts/review subscription`이 질문을 만들고 `pmx-run`이 작업을 시작할 때 프로젝트마다 한 번 물으며, "쓰기"라고 답하기 전에는 OpenAI로 아무것도 보내지 않는다. 검토자끼리는 서로를 보지 못하고, 메인 모델이 지적마다 결정해(다수결 아님) `product/features/<slug>/cross-review.md`에 적는다. 기획 단계에서 사람이 정할 지적은 따져 묻기 질문에 들어간다. 자율 작업도 커밋마다 같은 범위와 배정을 쓰고, 리더는 시작 화면에서 승인된 범위로 기획 리뷰를 돈다. 사람의 Codex가 자리를 맡으면 시작 화면에 보인다. 모델 설정은 터미널에서 `scripts/pmx-config cross-review`로 한다.

Self-correct: `scripts/verify`는 실패마다 메인 체크아웃의 `.pmaster/mistakes.jsonl`에 작업과 실패 서명당 한 줄을 남긴다(red 단계, detached HEAD, CI에서는 남기지 않는다. INCONCLUSIVE와 불안정한 실행은 실수가 아니지만 STOP은 남긴다). 같은 서명이 서로 다른 작업 `selfCorrect.threshold`개에서 실패하거나 사람이 지킬 규칙을 말하면, `pmx-correct` 스킬(pmx-run 6절, 기능 커밋과 판정 뒤)이 그것을 검사나 지침 한 줄로 바꾼다. 새 검사는 `scripts/prove-check`로 증명한다(기준에서 통과, 재현만 있으면 통과, 둘을 합치면 실패). 보호 경로 변경은 사람이 `! git apply`로 적용하는 패치로 남고, guard가 agent의 적용을 막는다. 변경은 별도의 `chore(correct)` 커밋으로 들어가며 판정자가 다시 확인한다.

## 설정

[configuration.ko.md](configuration.ko.md) 참고.
