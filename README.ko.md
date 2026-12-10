# pmaster
<!-- updated: 2026-12-10 -->

AI 코딩 agent로 서비스를 만드는 프로젝트 템플릿이자 작업 방식이다. 사람이 하던 승인 대부분을 기계 검사와 별도의 판정자가 대신한다.

언어: [English](README.md) | 한국어 | [中文](README.zh.md)

## 소개

pmaster는 새 프로젝트나 이미 있는 프로젝트에 AI 코딩 agent(Claude Code 우선)가 따를 정해진 작업 방식을 넣는다. 사람은 무엇을 만들지와 무엇이 되면 끝인지를 승인한다. 그 뒤 끝났는지는 스크립트가 정한다: `scripts/verify`가 검사와 승인된 acceptance 항목을 돌리고, `scripts/audit-run`이 약해진 테스트를 찾고, 별도의 judge agent가 깨끗한 사본에서 둘을 다시 돌린다. 반복되는 실수는 새 검사가 된다.

```mermaid
flowchart LR
  A[pmx-init 또는 pmx-adopt] --> B[pmx-plan: intent와 acceptance 항목]
  B -->|사람 승인| C[pmx-run: 기능 브랜치에서 구현]
  C --> D[scripts/verify와 audit-run]
  D -->|NOT VERIFIED| C
  D -->|VERIFIED| E[judge agent가 깨끗한 사본에서 다시 실행]
  E --> F[scripts/land]
  F -->|사람이 승인하거나 PR을 merge| G[main]
```

사람에게 묻는 곳(전체 표는 `pmx-run` 스킬에 있다):

| 단계 | 사람 |
|---|---|
| 기능의 intent와 acceptance 항목 | 늘 승인 |
| 디자인, 큰 변경의 계획, 되돌리기 어려운 결정 | 승인 |
| main 반영 | 승인하거나 pull request를 merge |
| 테스트 삭제, 승인된 acceptance 항목 변경 | 리뷰. 그때까지 verify는 계속 실패 |
| 배포, 데이터 삭제, 외부 메시지 | 늘. guard가 배포 명령을 막는다 |

## 빠른 시작

1. pmaster를 clone하고 `scripts/doctor`로 도구를 확인한다. Java만 실패하면 백엔드 없는 프로젝트는 만들 수 있다(필요한 도구 참고).
2. 새 프로젝트는 다른 폴더에 `scripts/pmx-init`(터미널 마법사) 또는 Claude Code의 `/pmx-start`(같은 질문을 대화로)로 만든다. 이미 있는 프로젝트는 `scripts/pmx-init --adopt <저장소>` 또는 `/pmx-adopt`로 연결한다.
3. 그 프로젝트에서 `npm ci`(프론트엔드가 있으면 `(cd frontend && npm ci)`도)와 `scripts/verify --all`을 실행하고, agent에게 기능을 요청한다. 그냥 `scripts/verify`는 merge-base 뒤 바뀐 것만 검사하므로 갓 만든 프로젝트에서는 검사를 하나도 돌리지 않는다. agent는 `pmx-plan`과 `pmx-run`을 따른다.

```sh
git clone https://github.com/hyeon0208/pmaster.git && cd pmaster
git config core.hooksPath .githooks
scripts/doctor
scripts/pmx-init
```

![scripts/pmx-init 마법사](docs/assets/pmx-init.gif)

터미널이 없으면(agent, CI) `scripts/pmx-init --answers <파일> --out <폴더>`를 쓴다. 파일은 마법사 질문 키를 담은 JSON이고 `scripts/test/fixtures/pmx-init/default.answers.json`과 같은 모양이다. 키마다 뜻은 `/pmx-start` 스킬에 있다. 같은 답이면 같은 프로젝트를 만든다. 새 프로젝트에는 고른 스택과 그 스킬(`SKILLS.md`)·검사, 첫 커밋, git hook만 들어간다.

기존 프로젝트 연결은 기본이 미리 보기이고, `--yes`면 `chore/pmx-adopt` 브랜치에 pmaster 검사·hook·스킬을 쓴다. 프로젝트 코드는 바꾸지 않는다(`AGENTS.md`·`CLAUDE.md`·`.gitignore`에 줄만 덧붙임). 프로젝트의 테스트 명령은 `workflow.config.json`의 `checks`에 들어간다.

## 지원 범위

| 영역 | 정식 | 실험적 | 준비 중 |
|---|---|---|---|
| 백엔드 | Kotlin + Spring Boot | — | NestJS |
| 프론트엔드 | React + Vite | Next.js | Next.js full stack |
| Git 모드(`scripts/pmx-init --mode`) | `fast`(작업 브랜치 → `main`, PR 없음), `team`(작업 브랜치 → `dev`, PR), `custom` | — | — |
| 디자인 단계 | AI가 쓰는 HTML 페이지, 없음 | — | Pen |
| 프로젝트 준비 | `pmx-init`(새 프로젝트), `pmx-adopt`(기존 프로젝트) | — | `pmx-update`(다시 맞추기) |
| 문서 | 영어, 한국어, 중국어 | — | — |
| 커밋과 push | `scripts/land`가 보여 주는 명령을 사람이 실행(기본), `git.autoCommit`·`git.autoPush`면 AI | — | — |
| 병렬 세션(`scripts/pmx-session`) | tmux, Herdr | cmux(문서대로 만듦, 실제 실행 전) | 그 밖의 터미널: 실행할 명령을 보여 줌 |

Next.js는 실제 프로젝트 하나에 써 본 뒤 정식으로 올린다.

## 필요한 도구

`scripts/doctor`로 확인한다. 필수 도구가 없거나 버전이 낮으면 exit 1로 끝난다.

| 도구 | 필요 | 쓰는 곳 |
|---|---|---|
| git | 필수 | 브랜치, hook, 반영 |
| Claude Code(`claude`) | 필수 | agent와 그 hook·스킬 |
| Node.js(`frontend/.nvmrc`의 버전) | 필수 | 스크립트, 검사, 프론트엔드 |
| Java(`backend/build.gradle.kts`의 버전) | 필수 | 백엔드 빌드와 테스트 |
| Docker | 필수 | 로컬 데이터베이스(`scripts/dev-up`) |
| GitHub CLI(`gh`) | 필수 | pull request, CI 상태 |
| gitleaks | 필수 | git hook과 CI의 비밀값 검사 |
| Playwright와 Chromium | 선택 | `verify` 스킬의 스크린샷 |

Java는 Spring Boot 백엔드에만 필요하다. doctor가 없거나 낮다고 하면 그 JDK를 설치하거나 백엔드 없이 만든다. Terraform은 인프라로 Terraform을 고를 때 필요하고, doctor는 확인하지 않는다.

`scripts/doctor`는 git이 `.githooks/`의 hook을 쓰는지도 확인한다(`git config core.hooksPath .githooks`).

## 구조

| 경로 | 내용 | 새 프로젝트에 |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md` | agent 규칙 | 들어감 |
| `SKILLS.md`, `.claude/skills/` | 어떤 일에 어떤 스킬을 쓸지, 그리고 스킬 | 고른 스킬 |
| `.claude/agents/judge.md`, `.claude/settings.json` | judge agent, guard와 Stop hook | 들어감 |
| `workflow.config.json` | 브랜치 전략, 반영 방식, 한도([docs/configuration.md](docs/configuration.md)) | 들어감 |
| `product/` | `PRODUCT.md`와 기능별 폴더(intent, acceptance 항목, progress) | 빈 상태 |
| `PLAN.md`, `TASKS.md` | 승인된 기술 결정, 작업 목록 | 들어감 |
| `backend/`, `frontend/`, `infra/`, `frontend/design/` | 스택 시작점 | 고른 것 |
| `scripts/`, `.githooks/`, `.github/` | verify, audit-run, land, doctor, git hook, CI | 들어감 |
| `docs/` | 동작 방식, 설정, ADR, 구현 레퍼런스 | 들어감 |
| `templates/` | 다른 스택(Next.js) | 고르면 `frontend/`로 |
| `examples/` | 기능 하나가 있는 데모 프로젝트([examples/README.md](examples/README.md)) | 안 들어감 |
| `docs/project/` | pmaster 자체 개발 기록 | 안 들어감 |

## 동작 방식

[docs/how-it-works.ko.md](docs/how-it-works.ko.md)를 본다.

## 지원 agent

주 대상은 Claude Code다. guard(PreToolUse hook), Stop hook, 스킬, judge agent가 Claude Code 기능이다. 다른 agent(Codex 등)는 `AGENTS.md`를 읽고 `scripts/verify`, git hook, CI에서 같은 판정을 받지만 guard와 Stop hook은 없다.

## 한계

- agent 쪽 guard(PreToolUse hook)는 명령을 글자로 읽는다. `node -e`, `python -c`, 스크립트 파일처럼 코드가 직접 쓰는 것은 통과한다. 실제로 막는 것은 git hook, CODEOWNERS, branch protection, CI다. GitHub가 없는 저장소(원격 없음, branch protection 없음)에서는 guard, git hook, 로컬 `scripts/verify`만 동작한다.
- `.pmaster/state/`(반복 횟수)는 git에 없어서 guard만 보호한다.
- `TASKS.md`에서 작업을 Completed로 옮기는 일은 hook이 검사하지 않는다. pmx-run은 VERIFIED 뒤에만 옮기고 CI가 verify를 다시 돌린다. `git.autoCommit: false`(기본)이면 사람이 추천 커밋을 순서대로 실행했는지는 검사하지 않는다. PR이나 main에 올라간 커밋은 CI가 red 검사를 다시 돌린다.
- 디자인과 구현 스크린샷은 agent가 비교한다. 픽셀 비교는 하지 않는다.
- 테스트를 지우거나 승인된 acceptance 항목을 바꾸면 사람이 동의해도 verify는 계속 실패한다. 사람이 그 검사가 실패한 채로 merge한다. 예외를 주는 장치는 아직 없다.
- hook은 루트 `.claude/settings.json`에 등록되어 있다. 하위 폴더(예: `examples/example-domain`)에서 시작한 세션은 스킬과 judge agent는 찾지만 hook은 돌지 않아 guard와 Stop hook이 적용되지 않는다. 세션은 저장소 루트에서 시작하고 `--root <폴더>`를 넘긴다.
- agent 정의(`judge.md` 등)는 세션을 시작할 때 읽힌다. 고친 내용은 다음 세션부터 적용된다.
- 스킬·agent 파일은 Markdown이라 verify가 내용을 검사하지 않는다. 사람이 리뷰한다.
- 자가 교정은 실수를 verify 실패 시그니처로 묶는다. 식별자 이름이 들어가는 lint·타입 오류는 이름마다 시그니처가 달라서, 이름만 다른 반복은 같은 실수로 세지 않는다.
- 실수 기록(`.pmaster/mistakes.jsonl`)은 git에 없고 보호되지 않는다. 이미 강제되는지 판단과 수단 고르기는 agent 판단이다. `scripts/prove-check`는 새 검사가 재현을 잡고 기준에서 통과한다는 것만 보여 준다. 검사가 원인을 겨누는지는 `chore(correct)` 커밋을 리뷰하는 사람이 본다.
## 라이선스

MIT. [LICENSE](LICENSE)를 본다.
