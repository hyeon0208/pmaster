# 문서와 파일
<!-- updated: 2026-12-31 -->
<!-- pmaster:documents -->

언어: [English](documents.md) | 한국어 | [中文](documents.zh.md)

pmaster가 만들고 쓰는 모든 문서와 파일을 한 장에 모았다: 어디 있나, 누가 쓰나, 언제 읽나, Git에 들어가나, 언제 지워지나. 의도를 남기는 기록(기획서, 완성 기준, 결정)은 지우지 않고, 끝없이 쌓이는 기록만 정리한다. 상태 파일은 스크립트와 hook이 자동으로 만들며 손으로 고치지 않는다. 스크립트가 이 가이드에 없는 `.pmaster/` 파일을 쓰면 `npm run check:docs`가 실패한다.

## 기획과 정책

| 무엇 | 어디 | 누가 쓰나 | 언제 읽나 | Git | 언제 지워지나 |
|---|---|---|---|---|---|
| 제품 정책 | `product/PRODUCT.md` | AI가 쓰고 사람이 승인 | 기능을 기획할 때 | 예 | 지우지 않음 |
| 용어집(용어, 코드 이름, 쉬운 설명) | `product/GLOSSARY.md` | AI가 쓰되 사람이 확인한 말만, 기획 승인 뒤에 | 기획할 때, 이름을 지을 때, 코드를 검토할 때 | 예 | 지우지 않음 |
| 기술·플랫폼 선택 | `PLAN.md` | AI가 쓰고 사람이 승인 | 기술을 고르거나 `infra/`, compose, 의존성 파일을 바꿀 때 | 예 | 지우지 않음 |
| 작업 목록 | `TASKS.md` | AI, 작업을 시작하고 끝낼 때 | 작업마다 시작할 때, `/pmx-status`·프롬프트 hook·세션 시작 hook(main에서 작업을 찾으려고 로컬 작업 브랜치의 TASKS.md도) | 예 | 지우지 않음(줄이 Completed로 옮겨짐) |
| 프로젝트 소개 | `README.md`, `README.ko.md`, `README.zh.md` | AI, 변경과 함께 | 사람 | 예 | 지우지 않음 |
| 이슈, PR, 릴리즈 템플릿 | `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`, `.github/release_template.md` | pmaster(프로젝트에 자기 것이 있으면 그대로) | 이슈, PR, 릴리즈 글을 쓸 때 | 예 | 지우지 않음 |

## AI 지침

| 무엇 | 어디 | 누가 쓰나 | 언제 읽나 | Git | 언제 지워지나 |
|---|---|---|---|---|---|
| 프로젝트 규칙 | `AGENTS.md`(폴더마다 둔 `AGENTS.md`도) | 사람, 바로잡기가 규칙 줄을 더함 | 세션마다 | 예 | 지우지 않음 |
| Claude Code 진입점 | `CLAUDE.md` | 사람 | 세션마다(`AGENTS.md`를 불러옴) | 예 | 지우지 않음 |
| 스킬 표 | `SKILLS.md` | 사람 | 스킬을 고를 때 | 예 | 지우지 않음 |
| 스킬과 판정자 | `.claude/skills/<name>/SKILL.md`, `.claude/agents/<name>.md` | 사람(보호 경로) | 그 단계를 돌릴 때 | 예 | 지우지 않음 |
| Codex용 같은 것 | `.agents/skills/pmx-run/SKILL.md`, `.codex/agents/judge.toml`, `.claude/skills/pmx-run/codex.md` | 사람(보호 경로) | Codex. 앞의 둘은 위 파일을 가리키기만 함 | 예 | 지우지 않음 |
| 전문가 가이드 | `docs/experts/<expert>.md` | pmaster | 단계를 시작할 때(그 스킬이 가이드를 가리킴) | 예 | 지우지 않음 |
| 서비스에 맞춘 전문가 문장 | `product/experts/<expert>.md` | AI가 제안하고 사람이 승인(`pmx-fit`) | 전문가 가이드와 함께 | 예 | 지우지 않음 |
| 레퍼런스 코드 | `docs/reference-code/<area>/<stack>/` | 사람 | 구현하기 전 | 예 | 지우지 않음 |

## 기능 문서

| 무엇 | 어디 | 누가 쓰나 | 언제 읽나 | Git | 언제 지워지나 |
|---|---|---|---|---|---|
| 기능 기획서 | `product/features/<feature>/intent.md` | AI가 쓰고 사람이 승인 | 그 기능을 구현할 때 | 예 | 지우지 않음 |
| 완성 기준 | `product/features/<feature>/acceptance.json` | AI가 쓰고 사람이 승인(승인된 항목을 바꾸려면 사람) | `scripts/verify`가 실행마다 | 예 | 지우지 않음 |
| 구현 계획 | `product/features/<feature>/implementation.md`, `plan.md` | AI | 큰 변경을 구현하는 동안 | 예 | 지우지 않음 |
| 진행 기록 | `product/features/<feature>/progress.md` | AI, verify, Stop hook(덧붙이기만). pmx-run이 작업을 시작할 때 `task: <id> (<종류>)` 줄(`feature`, `bug`, `refactor`, `other`), 끝낸 기능이나 버그에서 고친 위키 페이지나 고칠 것이 없는 이유를 적은 `wiki:` 줄, 판정 뒤 `judge: <verdict> (<판정 키>)` 줄, CI가 판정하는 곳에서는 `re-review: <CLEAR\|OPEN> (<키>)` 줄 | 그 기능을 이어서 할 때, `/pmx-status`와 이어 하기가 단계를 셀 때(날짜로 시작하는 기록 줄만) | 예 | 지우지 않음 |
| 검토 기록 | `product/features/<feature>/cross-review.md` | `scripts/review`와 검토자 | 검토 지적을 고칠 때 | 예 | 지우지 않음 |
| 결정 질문(자율 작업) | `product/features/<feature>/questions.md` | 자율 작업 리더 | `scripts/pmx-auto decide`의 의견자 | 예 | 지우지 않음 |
| 디자인 캔버스 | 디자인 폴더의 `index.html`과 `screens/` (폴더는 `node scripts/lib/apps.mjs`가 알려 줌): 서비스의 화면을 사용자가 누르는 순서대로 이은 것. 캔버스 전의 디자인은 그 폴더의 `<feature>/` | AI가 쓰고 사람이 승인 | 화면 작업 전 | 예 | 지우지 않음 (작업이 끝나면 새 시안이 지금 화면이 됨) |

## 프로젝트 문서

| 무엇 | 어디 | 누가 쓰나 | 언제 읽나 | Git | 언제 지워지나 |
|---|---|---|---|---|---|
| 위키 페이지(서비스가 무엇을 하고 지금 어떻게 동작하나, 주제별) | `docs/wiki/<kind>/<name>.md`, `docs/wiki/overview.md` | AI, 바뀔 때마다 고침 | 질문에 답하거나 변경을 기획할 때. `paths`가 있으면 그 아래 코드를 바꾸기 전(읽기 전까지 문서 guard가 막음) | 예 | 지우지 않음(고쳐 가며 씀) |
| 위키 페이지 규칙 | `docs/wiki/README.md` | pmaster | 페이지를 쓰기 전 | 예 | 지우지 않음 |
| 위키로 정리한 문서의 원본 | `docs/raw/<날짜>-<이름>` | 계획이 승인된 뒤 AI가 사본을 둠(`pmx-wiki`), 또는 사람 | 페이지를 원본과 대조할 때 | 아니오(git에 무시됨) | 사람이 지움. 폴더를 지우면 함께 사라지므로 원본은 따로 보관 |
| 주제 문서(지금 어떻게 동작하나, 아직 위키로 옮기지 않은 것. 위키가 생기기 전에 만든 프로젝트에만 있음) | `docs/topics/<name>.md` | AI, 바뀔 때마다 고침 | 그 `paths` 아래 코드를 바꾸기 전(읽기 전까지 문서 guard가 막음) | 예 | 지우지 않음(고쳐 가며 씀) |
| 결정 기록(왜) | `docs/adr/NNNN-<title>.md` | AI가 쓰고 사람이 승인 | 이유가 필요하거나 결정을 바꿀 때 | 예 | 지우지 않음(새 기록으로 대체) |
| 위키 목차 | `docs/wiki/index.md` | `npm run docs:index`와 문서 guard | 질문을 받거나 변경을 기획할 때 가장 먼저 | 예 | 다시 만들어짐 |
| pmaster 사용법(뭐라고 말하거나 치나, 동작 방식, 설정, 이 가이드) | `docs/pmaster/` | pmaster | pmaster 쓰는 법을 물을 때 | 예 | 지우지 않음. pmaster를 업데이트하면 새것으로 바뀜 |

## 설정

| 무엇 | 어디 | 누가 쓰나 | 언제 읽나 | Git | 언제 지워지나 |
|---|---|---|---|---|---|
| 작업 방식 설정 | `workflow.config.json`(형식 `workflow.schema.json`) | 사람(보호 경로) | 모든 스크립트와 hook | 예 | 지우지 않음 |
| Hook과 권한 | `.claude/settings.json` | 사람(보호 경로) | Claude Code | 예 | 지우지 않음 |
| Codex용 hook | `.codex/hooks.json` | 사람(보호 경로) | Codex, 사람이 `/hooks`에서 신뢰한 뒤 | 예 | 지우지 않음 |
| 보호 경로의 코드 소유자 | `.github/CODEOWNERS` | `scripts/lib/guard.mjs`에서 생성 | GitHub | 예 | 지우지 않음 |

## 기록과 상태

`.pmaster/` 아래는 모두 스크립트와 hook이 만들고, `.pmaster/installed.json` 말고는 Git에 들어가지 않으며(gitignore), 손으로 고치지 않는다. 작업 폴더(worktree)들은 원래 폴더의 `.pmaster/mistakes.jsonl`을 함께 쓴다.

| 무엇 | 어디 | 누가 쓰나 | 언제 읽나 | Git | 언제 지워지나 |
|---|---|---|---|---|---|
| 검사 증거(verify 실행마다 결과, 로그, `verify.pid`, `running.json`) | `.pmaster/evidence/<feature>/<run>/` | `scripts/verify`(에이전트가 `.pmaster/evidence`, 기능 폴더, 실행 폴더에 쓰기·복사·링크·풀기·지우기를 하면 링크를 거쳐도 guard가 막음. 다른 guard 규칙처럼 `node -e`처럼 스스로 파일을 쓰는 스크립트는 막지 못하는 첫 번째 층) | 사람, `scripts/land`, 같은 실패 횟수를 세는 verify(결과마다 횟수를 `streak`에 이어 적어 실행 폴더가 지워져도 줄지 않음), `/pmx-status`·프롬프트 hook·세션 시작 hook(지금 브랜치의 마지막 실행) | 아니오 | verify할 때마다 기능별로 최근 5개(`maxSameFailure` 이상)와 마지막 통과만 남기고, 30일 지난 실행은 그 마지막 통과를 빼고 지움. 끝난 실행은 바로 개수에 들고, 결과가 없는 폴더(아직 도는 verify, 찍는 중인 화면 사진)만 10분 동안 남김 |
| 화면 사진과 API 호출 | `.pmaster/evidence/<feature>/<time>-drive/` | AI(`verify`, `design-sync` 스킬) | 사람 | 아니오 | 위 실행과 같이 정리 |
| 실수 기록 | `.pmaster/mistakes.jsonl` | `scripts/verify`, `scripts/mistakes` | `pmx-correct`(`scripts/mistakes due`) | 아니오 | 해결됨·이미 막힘 줄은 해결한 지 90일 뒤, 나머지는 남김 |
| 바로잡기 패치 | `.pmaster/corrections/<id>/` | `pmx-correct` | 패치를 적용하는 사람 | 아니오 | 손으로 |
| Codex에서 만든 보호 파일 변경 | `.pmaster/patches/<name>.patch` | AI, Codex에서 | 패치를 적용하는 사람 | 아니오 | 손으로 |
| red 기록 | `.pmaster/state/red.json` | `scripts/verify`(잠금 안에서 합침) | verify의 red 검사, `/pmx-status`와 hook의 테스트 먼저 단계 | 아니오 | 지우지 않음(작음) |
| 마지막 VERIFIED 커밋과 내용 | `.pmaster/state/last-verified.json` | `scripts/verify` | Stop hook(같은 내용은 다시 검증하지 않음) | 아니오 | 덮어씀. 뒤의 verify가 VERIFIED가 아니면 지움 |
| Stop hook 횟수 | `.pmaster/state/stop-hook.json`, `.pmaster/state/stop-hook.log` | Stop hook | Stop hook | 아니오 | 덮어씀, 기능 없는 작업에서 멈춤을 허용할 때만 로그가 늘어남 |
| 기능 없는 같은 실패 기록 | `.pmaster/state/same-failure.log` | `scripts/verify` | 사람 | 아니오 | 손으로 |
| 쓰기 잠금 | `.pmaster/state/red.json`, `.pmaster/mistakes.jsonl` 옆의 `<file>.lock/` | `scripts/lib/state-file.mjs` | 그 파일을 다음에 쓰는 쪽 | 아니오 | 쓰기가 끝나면 바로(10초 지난 잠금은 지움) |
| 스킬 지문 | `.pmaster/state/skills-hash` | SessionStart hook | SessionStart hook | 아니오 | 덮어씀 |
| Codex의 검토자로 Claude를 켤 수 있다고 알린 것 | `.pmaster/state/claude-reviewer-told` | Codex에서 돌린 `scripts/review` | 다음 `scripts/review` | 아니오 | 지우지 않음(빈 파일) |
| Codex 세션에서 hook이 돈 흔적 | 모든 worktree가 함께 쓰는 git 폴더의 `pmaster/codex/<session>` | Codex에서 도구 앞에 도는 검사 | 그 세션의 `scripts/verify`와 `scripts/land` | 아니오 | 손으로(한 줄씩) |
| pmaster 버전 기록(버전·커밋·원본·pmaster 파일과 블록마다 지문) | `.pmaster/installed.json` | `scripts/pmx-init`, `scripts/pmx-init --adopt`, `scripts/pmx-update` | `scripts/pmx-update`, SessionStart hook | 예(`git add -f`로 넣음) | 지우지 않음, 업데이트마다 다시 씀 |
| 새 릴리스 확인 | `.pmaster/state/update-check.json` | SessionStart hook(하루 한 번까지) | SessionStart hook | 아니오 | 덮어씀 |
| 로컬 앱 상태 | `.pmaster/state/dev-up/` | `scripts/dev-up` | `scripts/dev-up --down` | 아니오 | 멈출 때 |
| 병렬 세션 | `.pmaster/sessions`, `.pmaster/handoff.md`, `.pmaster/session-result.md`, `.pmaster/before-merge.patch` | `scripts/pmx-session` | 새 세션과 `scripts/pmx-session results` | 아니오 | 세션을 합친 뒤 |
| PR 글 | `.pmaster/pr/<task>.md` | AI, 템플릿을 채워서 | `scripts/land --body`와 자율 작업 실행기 | 아니오 | 손으로 |
| 비공개 이름(pmaster 저장소만) | `.pmaster/private-names.txt` | 사람 | `scripts/check-private.mjs` | 아니오 | 손으로 |
| 이전 버전(더 쓰지 않음) | `.pmaster/state/attempts.json`, `.pmaster/state/docs-read/` | 지금은 없음: 같은 실패 횟수는 증거에서, 읽은 문서는 세션 대화 기록에서 판단 | 읽지 않음 | 아니오 | 다음 verify와 세션 시작이 지움 |

## 자율 작업

| 무엇 | 어디 | 누가 쓰나 | 언제 읽나 | Git | 언제 지워지나 |
|---|---|---|---|---|---|
| 실행 상태와 승인 | `~/.pmaster/auto/<repo>/` | `scripts/pmx-auto`와 그 hook | 실행기 | 아니오 | 실행기가 |
| 말로 맡긴 문장과 작업 목록 | `~/.pmaster/auto/<repo>/handover/<list>.json`. 이미 쓴 말의 시각과 마지막으로 멈춘 시각은 `used-words.json`, `last-stop.json` | guard의 hook, `scripts/pmx-auto handover`, 정지 | `scripts/pmx-auto handover` | 아니오 | `handover/<list>.json`은 읽을 때. 나머지 둘은 남음 |
| 도는 실행 뒤에 기다리는 작업, 기다렸지만 시작하지 않은 작업과 까닭 | `~/.pmaster/auto/<repo>/queue/`, `~/.pmaster/auto/<repo>/not-started.json` | `scripts/pmx-auto handover`, 실행기 | 앞의 실행을 끝낸 실행기와 `/pmx-auto status` | 아니오 | 기다리는 것은 꺼내거나 멈출 때, 까닭은 다음에 시작할 때 |
| 멈춘 실행이 이어 갈 상태 | `~/.pmaster/auto/<repo>/runs/<run>/sealed/`, 그 해시는 origin의 `refs/pmx-auto/<run>` | 실행기(저장할 때마다) | `/pmx-auto resume` 때 실행기 | 아니오 (ref에는 해시만) | 실행이 완료될 때. 멈춘 실행의 ref는 이 컴퓨터에서 새 실행을 시작할 때 |
| 통과하지 못한 고정 검사의 로그 | `~/.pmaster/auto/<repo>/runs/<run>/checks/` | 실행기 | 고치는 리더와 사람(보고서에 폴더가 적힘) | 아니오 | 실행 기록과 함께(최근 10번만 남음), 작업마다 마지막 6번 |
| 실행기가 fetch·push·`gh`를 하는 저장소(시작할 때의 git 설정을 담음) | `~/.pmaster/auto/<repo>/origin/` | 실행기, 실행을 시작할 때 | 실행기. 설정은 본인만 읽을 수 있음 | 아니오 | 실행이 끝나거나 멈출 때 |
| 도는 단계가 시작하기 전의 git 설정, 표시, git hook | `~/.pmaster/auto/<repo>/runs/<run>/git-before.jsonl`, `~/.pmaster/auto/<repo>/runs/<run>/git-hooks-before.jsonl` | 실행기 | `/pmx-auto resume` 때 실행기와, 바뀐 것을 되돌리는 사람. 본인만 읽을 수 있음 | 아니오 | 실행 기록과 함께(최근 10번만 남음) |
| 실행을 시작할 때의 origin 주소, git 설정과 hook(이름만 알리는 것은 해시만) | `~/.pmaster/auto/<repo>/runs/<run>/git-start.json` | 실행기, 실행을 시작할 때 | `/pmx-auto resume` 때 실행기와, 바뀐 것을 되돌리는 사람. 본인만 읽을 수 있음 | 아니오 | 실행이 완료되면 |
| 커밋을 판정하는 저장소 | `~/.pmaster/auto/<repo>/runs/<run>/git/<task>-…/` | 실행기, 회차마다 새로 | 실행기(고정 검사와 검토자는 객체를 빌려 읽음) | 아니오 | 작업이 끝나면 |
| 실행 작업 폴더와 고정 도구 | `~/.pmaster/auto-work/<repo>/<run>/` | 실행기 | 리더와 검토자 | 아니오 | 실행이 끝난 뒤 |
| 아침 보고서 | `.pmaster/auto/<date>/report.md` | 실행기 | 실행 뒤 사람 | 아니오 | 손으로 |
