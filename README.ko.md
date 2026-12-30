# pmaster
<!-- updated: 2026-12-29 -->

AI 코딩 agent(Claude Code 우선)가 만들기 전에 내 뜻을 제대로 이해했는지 먼저 확인하고, "다 했다"는 AI의 말 대신 증거로 완료를 판정하며, agent의 컨텍스트에는 스킬을 적게 두는 작업 방식이다.

언어: [English](README.md) | 한국어 | [中文](README.zh.md)

프로젝트 템플릿으로 쓴다. 새 프로젝트를 여기서 만들거나 이미 있는 프로젝트에 연결한다. 그다음에는 평소 말로 기능을 요청하면 된다. pmaster의 스킬과 hook이 요청을 기획, 테스트, 검사, 독립 판정까지 끌고 가고, 사람이 정해야 하는 곳에서 멈춘다.

## 왜 만들었나

- **병목이 옮겨 갔다.** agent는 코드를 빨리 쓴다. 문제는 내가 원한 것과 다른 것을 만들고, 그걸 늦게 안다는 점이다. pmaster는 agent가 이해한 내용(초안, 질문, 쉬운 말로 다시 설명, 한 장 요약)을 먼저 보여 주게 하고, 승인이 기록될 때까지 hook이 코드 수정을 막는다(첫 겹, 한계 참고).
- **agent의 "다 했어요"는 증거가 아니다.** 완료는 사람이 승인한 acceptance 항목으로 돌리는 `scripts/verify`, 약해진 테스트를 찾는 `scripts/audit-run`, 그리고 둘을 기준 브랜치의 스크립트로 한 번 더 돌린 결과가 정한다. PR을 쓰면 CI가, 아니면 별도의 judge agent가 돌린다.
- **스킬이 많다고 agent가 똑똑해지지 않는다.** 모델이 부를 수 있는 스킬은 요청마다 설명이 들어간다. 비슷한 스킬이 많으면 컨텍스트가 붐비고 엉뚱한 스킬을 고른다. pmaster는 진입 스킬 하나만 켜 두고 나머지는 단계가 필요할 때만 읽는다.

| | 직접 프롬프트 | 스킬을 많이 쌓기 | pmaster |
|---|---|---|---|
| AI가 의도를 이해했나? | 코드가 나온 뒤에야 안다 | 어떤 스킬이 불리느냐에 달림 | 코드 전에 다시 설명하고 승인받음. 그 전에는 코드 수정이 막힘 |
| 완료는 누가 말하나? | agent | agent | `scripts/verify`, `audit-run`, 다시 돌리는 CI나 judge agent |
| 늘 컨텍스트에 있는 것 | 내 프롬프트 | 모든 스킬 설명 | `AGENTS.md`, 진입 스킬 하나, 문서 목록, 단계 한 줄 |
| 반복되는 실수 | 매번 손으로 다시 고침 | 스킬을 또 하나 더할 수도 | 검사로 바뀜(`pmx-correct`) |

## 빠른 시작

git, Claude Code, Node.js, Docker, GitHub CLI, gitleaks가 필요하다. Java는 Spring Boot 백엔드를 쓸 때만 필요하다(필요한 도구 참고).

```sh
git clone https://github.com/hyeon0208/pmaster.git && cd pmaster
git config core.hooksPath .githooks
scripts/doctor
scripts/pmx-init
```

1. `git config` 줄은 사람이 직접 실행한다. agent가 hook 설정을 바꾸는 것은 guard가 막는다. `scripts/doctor`는 없는 도구를 보여 주고, 필수 도구가 없으면 1로 끝난다. Java만 실패하면(필요한 버전을 알려 준다) 백엔드 없는 프로젝트는 만들 수 있다.
2. `scripts/pmx-init`는 질문을 한 화면에 하나씩 보여 주고, 진행 정도와 앞에서 고른 답, 선택지마다 무엇이 달라지는지를 함께 보여 준다. 문서 언어, 서비스 이름, 규모, 구성(화면과 서버 분리, 서버만, 화면만), 스택, 폴더 구조, Git 모드, 폴더를 묻는다. 화면 스택을 고를 때는 만들어질 폴더를 보여 주고, 마지막 화면에서 답을 하나씩 고칠 수 있다. 그런 다음 고른 것만 담은 새 프로젝트를 첫 커밋과 git hooks까지 만들어 준다. Claude Code에서는 `/pmx-start`가 같은 질문을 대화로 묻는다.
   이미 있는 프로젝트는 `scripts/pmx-init --adopt <repo>`로 미리 본 뒤 `--yes`를 붙이면 `chore/pmx-adopt` 브랜치에 pmaster의 검사·hook·스킬을 쓴다(`/pmx-adopt`도 된다). 프로젝트 코드는 바꾸지 않는다. `AGENTS.md`, `CLAUDE.md`, `.gitignore`에 줄만 덧붙고, 프로젝트의 테스트 명령은 `workflow.config.json`의 `checks`에 들어간다. GitHub `origin`이 없는 저장소는 `githubOwner`(CODEOWNERS 소유자)를 넣은 답 파일이 필요하다: `--print-answers`로 초안을 출력해 키를 더하고 `--answers <file>`로 넘긴다. 루트에 자체 `package.json`이 있는 프로젝트(맨 위 폴더의 Next.js 앱 등)는 그 파일과 lock을 그대로 둔다. Next.js, React + Vite, Spring Boot 앱은 어디에 있어도 모두 찾아 `apps`(폴더, 스택, 역할)와 앱마다의 `check`나 `test` 명령으로 제안한다. `--yes`를 붙이기 전에 목록을 고친다. 다른 스택의 앱처럼 정하지 못한 것은 `To check`에 보여 준다. 연결한 프로젝트는 pmaster 스크립트와 `scripts/lib/`만 보호하므로 앱의 다른 `scripts/` 파일은 고칠 수 있다. `--yes`는 파일을 stage만 하고 커밋하지 않는다. 그다음 사람이 검토해 커밋하고, `git config core.hooksPath .githooks`로 hook을 켜고, `npm ci && scripts/verify --all`을 돌린 뒤 `chore/pmx-adopt`를 `main`에 합친다.
3. 프로젝트에서 `npm ci`(프론트엔드가 있으면 `(cd web && npm ci)`도), 그다음 `scripts/verify --all`. 그냥 `scripts/verify`는 기준 브랜치 이후 바뀐 것만 검사하므로 갓 만든 프로젝트에서는 아무 검사도 돌리지 않는다. GitHub에 올리려면 터미널에서 `scripts/pmx-config github`를 치고 비공개나 공개를 고른다: 저장소를 만들고, 비밀 값을 검사한 뒤 `main`을 올리고, 보호 규칙을 건다. 이미 GitHub에 있는 프로젝트에서는 규칙만 건다.
4. 첫 기능 시작: 프로젝트 폴더에서 `claude`를 열고 평소 말로 요청한다. 예: "장바구니에 쿠폰 적용 기능 만들어 줘". `pmx-run` 스킬이 받아 기획부터 시작한다. 추천 답과 함께 질문을 라운드로 묻고, 계획을 다시 설명한 뒤, acceptance 항목이 담긴 한 장 요약을 보여 주며 승인을 받는다. 코드는 그 뒤에 시작한다.

![scripts/pmx-init 마법사](docs/assets/pmx-init.gif)

터미널이 없을 때(agent, CI)는 `scripts/pmx-init --answers <file> --out <folder>`를 쓴다. 파일은 마법사 키를 담은 JSON이며 `scripts/test/fixtures/pmx-init/default.answers.json`과 같은 모양이다. `githubOwner`는 필수이고, `"none"`이면 백엔드·프론트엔드·디자인·인프라를 끈다. 키마다의 설명은 `/pmx-start` 스킬에 있다. 같은 답이면 같은 프로젝트가 나온다.

나중에 연결한 프로젝트로 pmaster 새 릴리스를 가져오려면 그 프로젝트에서 `/pmx-update`를 친다(터미널은 `scripts/pmx-update`, 미리보기). 릴리스가 바꾸는 것을 보여 준다: 바꾸거나 더하거나 지우는 pmaster 파일, 프로젝트가 고친 파일(새 것이나 합치기를 고르지 않으면 그대로), `workflow.config.json`에 더하는 설정, 그리고 맨 위에 안전장치를 약하게 하는 변경(빠진 CI 단계처럼 스크립트가 찾은 것과 릴리스가 스스로 적은 것). 릴리스 열쇠가 등록되면 그 열쇠로 서명하지 않은 태그는 거절한다. 반영은 사람이 Claude Code 밖 터미널에서 직접 실행하고(Claude Code 안에서는 스크립트가 `--yes`를 거절), 프로젝트 옆 worktree의 새 브랜치 `chore/pmx-update-<버전>`에 쓰고(합치기 전까지 지금 checkout은 그대로) 그곳에서 `scripts/verify`를 돌린다. 프로젝트는 pmaster 파일을 `.pmaster/installed.json`에 기록한다. 이 기록이 생기기 전에 연결한 프로젝트는 pmaster 클론에서 `scripts/pmx-update --project <path>`로 업데이트한다.

## 기능 하나가 흘러가는 순서

```mermaid
flowchart LR
  A[평소 말로 요청] --> B[pmx-run]
  B --> C[기획: 질문, intent, 다시 설명, 한 장 요약]
  C -->|사람이 승인| D[실패하는 테스트 먼저]
  D --> E[테스트 먼저 작은 단계로 구현]
  E --> F[scripts/verify]
  F -->|NOT VERIFIED| E
  F -->|VERIFIED| G[pmx-review, 그다음 CI나 judge agent가 기준 브랜치의 검사로]
  G --> H[scripts/land가 커밋과 합치기 명령 출력]
  H -->|사람이 실행하거나 PR을 merge| I[main 또는 dev]
```

사람에게 묻는 곳(전체 표는 `pmx-run` 스킬에 있다):

| 단계 | 사람 |
|---|---|
| 기능의 intent와 acceptance 항목 | 항상 승인 |
| 디자인, 큰 변경의 계획, 되돌리기 어려운 결정 | 승인 |
| 커밋과 push | `scripts/land`가 출력한 명령을 실행(기본). `scripts/pmx-config ai`가 AI가 어디까지 할지 묻는다: 명령만 보여 주기, 커밋, PR까지, 밤샘 자동 병합까지 |
| `main`이나 `dev`에 합치기 | 항상: 출력된 합치기 명령을 실행하거나 pull request를 merge |
| 테스트 삭제, 승인된 acceptance 항목 변경 | 검토. 그때까지 verify가 계속 실패 |
| 배포, 데이터 삭제, 외부 메시지 | 항상. guard가 배포 명령을 막는다 |

## 여섯 가지 생각과 그것을 지키는 장치

중요한 규칙은 `AGENTS.md`의 문장이 아니라 검사나 hook이다. 글에는 판단이 필요한 것만 남긴다. 규칙과 그것을 강제하는 장치의 전체 표는 [AGENTS.md](AGENTS.md)의 "Enforced Rules"에 있다.

| 생각 | 뜻 | 지키는 장치 |
|---|---|---|
| 의도 먼저 | AI가 이해한 것을 사람이 확인한 뒤에 만든다 | `pmx-plan` 체인(목표가 흐릴 때 인터뷰, grilling, 다시 설명, 의도 확인, 한 장 승인). plan gate hook이 승인이 기록될 때까지 `product/` 밖 코드 수정을, 그 뒤에는 디자인을 승인할 때까지 화면이 있는 앱의 코드 수정을 막는다. 승인한 디자인이 바뀌면 다시 막는다 |
| 증거로 완료 | 테스트 먼저. 판정과 증거 없이는 "완료"가 아니다 | `scripts/verify`(red 검사, 승인된 기준, 테스트 수), `scripts/audit-run`, CI 작업 `Verify (base checks)`나 `judge` agent, Stop hook |
| 글보다 구조 | 규칙은 린트, 타입, 스크립트로 | guard hook(보호 경로, 작업 흐름 우회), git hooks, CI, `npm run check:*` |
| 적은 스킬 | 지금 단계에 필요한 것만 컨텍스트에 | 다음 절 |
| 명령을 몰라도 흐름이 진행 | 진입 스킬 하나와 hook이 다음 단계를 연다. 새 세션은 멈춘 단계를 프로젝트의 `docsLanguage`로 보여 주고 "이어서 해줘"로 거기서 잇는다 | `pmx-run`, 프롬프트마다 붙는 단계 줄, `/pmx-status`(`scripts/pmx-status`), Stop hook |
| 실수는 구조로 | 반복된 실수는 또 하나의 당부가 아니라 검사가 된다 | `.pmaster/mistakes.jsonl`, `scripts/mistakes`, `pmx-correct`, `scripts/prove-check` |

## 스킬이 많으면 컨텍스트가 오염된다

모델이 늘 보는 것을 작게 유지하고, 각각을 한곳에 둔다.

- **진입 스킬 하나만 켠다.** 프로젝트에서 모델이 부를 수 있는 것은 `pmx-run`뿐이다(pmaster 저장소에서는 `pmx-start`, `pmx-adopt`도). 단계 스킬(기획, TDD, 리뷰, 백엔드, 프론트엔드, 인프라, verify)은 `disable-model-invocation: true`이고, 단계가 필요할 때 `pmx-run`이 경로로 읽는다. 사람은 여전히 `/<name>`으로 부를 수 있다. 이유: [ADR 0004](docs/project/adr/0004-built-in-skills-off-and-read-by-path.md).
- **직접 넣는 스킬은 쓰는 곳에.** 화면용으로 넣은 스킬은 `web/.claude/skills/`에(디자인 페이지용이면 `design/.claude/skills/`에) 두고, 그 폴더에서 시작한 세션에서만 읽힌다. 그런 세션에서는 hook이 돌지 않는다(한계 참고). 디자인 페이지용 스킬은 맨 위 폴더에서 시작한 세션의 디자인 단계에서도 읽는다.
- **중복은 알려 준다.** `npm run check:skills`가 프로젝트, 사용자 스킬, 플러그인의 설명을 비교해 남길 스킬 하나를 추천한다(합치지 않는다). 스킬 구성이 바뀌면 SessionStart hook이 이를 돌린다.
- **문서는 넣지 않고 목록만.** 어떤 `CLAUDE.md`도 문서 본문을 끌어오지 않는다. 세션은 문서마다 한 줄인 목록으로 시작하고, docs guard hook이 변경에 필요한 문서(기능의 intent, 그 코드를 다루는 주제 문서)를 먼저 읽어야 고칠 수 있게 한다. `/pmx-ask <질문>`은 문서에서 찾아 근거 문서와 줄을 대며 답한다. `/pmx-wiki`로 문서를 주면 정리 계획을 승인한 뒤 위키로 옮긴다.
- **스택 지식은 한곳에**, `docs/reference-code/`. 그 프로젝트 스택의 폴더만 읽는다.
- **아직 없음:** 스킬마다 효과를 재고 더는 도움이 안 되는 스킬을 지우는 일은 별도 기능으로 계획되어 있다. 지금 `scripts/eval-skills`는 변경 요청에는 `pmx-run`이 불리고 질문에는 안 불리는지 손으로 확인하는 시험일 뿐이다.

## 지원 범위

| 영역 | 지원 | 실험 | 아직 |
|---|---|---|---|
| 백엔드 | Kotlin + Spring Boot | — | NestJS |
| 프론트엔드 | React + Vite | Next.js | Next.js 풀스택 |
| Git 모드(`scripts/pmx-init --mode`) | `fast`(작업 브랜치 → `main`, PR 없음), `team`(작업 브랜치 → PR로 `dev`), `custom` | — | — |
| 디자인 단계 | AI가 쓰는 HTML 페이지, 없음 | — | Pen |
| 프로젝트 설정 | `pmx-init`(새 프로젝트), `pmx-adopt`(기존 프로젝트) | `pmx-update`(pmaster 새 릴리스 가져오기) | — |
| 문서 | 영어, 한국어, 중국어 | — | — |
| 커밋과 push | `scripts/land`가 출력한 명령을 사람이 실행(기본). `scripts/pmx-config ai`에서 고른 단계까지는 AI | — | — |
| 병렬 세션(`scripts/pmx-session`) | — | tmux, Herdr, cmux | 그 밖의 터미널: 실행할 명령을 출력 |
| `pmx-review`에서 다른 모델의 검토(`scripts/review`, 한꺼번에 보내기는 `scripts/cross-review`, 기본 꺼짐, 모델이 못 맡는 자리는 Claude가 대신) | — | Gemini, OpenRouter, Groq, Codex CLI(ChatGPT 구독으로도 됨, 프로젝트마다 한 번 물음), OpenAI 호환 | — |

Next.js는 실제 프로젝트에 써 본 뒤 지원으로 옮긴다. 세션과 교차 검토가 "실험"인 이유는 한계 절에 있다.

## 필요한 도구

`scripts/doctor`로 확인한다. 필수 도구가 없거나 너무 오래됐으면 1로 끝난다.

| 도구 | 필요 | 쓰는 곳 |
|---|---|---|
| git | 필수 | 브랜치, hook, 반영 |
| Claude Code(`claude`) | 필수 | agent와 그 hook, 스킬 |
| Codex CLI(`codex`, 0.163.0에서 확인) | 선택 | Codex에서 같은 흐름 쓰기, Claude Code에서 검토자 하나 더 |
| Node.js(`frontend/.nvmrc`의 버전) | 필수 | 스크립트, 검사, 프론트엔드 |
| Java(`backend/build.gradle.kts`의 버전) | 필수 | 백엔드 빌드와 테스트 |
| Docker | 필수 | `compose.yaml`로 앱을 로컬에서 띄우기(`scripts/dev-up`) |
| GitHub CLI(`gh`) | 필수 | pull request, CI 상태 |
| gitleaks | 필수 | git hooks, CI, 교차 검토의 비밀값 검사 |
| Playwright와 Chromium | 선택 | `verify` 스킬의 스크린샷 |

Java는 Spring Boot 백엔드에만 필요하다. doctor가 없다거나 오래됐다고 하면 알려 준 JDK를 설치하거나 백엔드 없음을 고른다. `scripts/verify` 자체는 Docker가 필요 없다. Terraform은 인프라가 Terraform일 때 필요하고, doctor는 확인하지 않는다.

`scripts/doctor`는 git이 `.githooks/`의 hook을 쓰는지도 확인한다(`git config core.hooksPath .githooks`).

## 폴더 구성

| 경로 | 담는 것 | 새 프로젝트에 |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md` | agent 규칙(`CLAUDE.md`는 `@AGENTS.md` 한 줄). 분야 폴더마다 따로 있다 | 있음 |
| `SKILLS.md`, `.claude/skills/` | 어떤 일에 어떤 스킬을 쓰는지, 그리고 스킬 | 고른 스킬 |
| `.claude/agents/judge.md`, `.claude/settings.json` | judge agent, hook | 있음 |
| `workflow.config.json` | Git 모드, 세션, 교차 검토, 한도([docs/pmaster/configuration.ko.md](docs/pmaster/configuration.ko.md)) | 있음 |
| `product/` | `PRODUCT.md`(정책), `GLOSSARY.md`(서비스에서 쓰는 말과 코드 이름)와 기능마다 폴더 하나: intent, acceptance 항목, progress, 구현 계획, 교차 검토 | 비어 있음 |
| `PLAN.md`, `TASKS.md` | 고른 스택과 호스팅, 작업 목록 | 있음 |
| `docs/wiki/`, `docs/adr/` | 서비스 위키와 자동으로 만드는 목차(지금 어떻게 동작하나), 왜 그렇게 골랐나 | 있음 |
| `backend/`, `frontend/`, `infra/`, `frontend/design/` | 스택 출발점 | 고른 것. `frontend/`는 `web/`으로, `frontend/design/`은 `design/`으로 |
| `compose.yaml`, `compose.override.yaml` | 앱·DB·프론트엔드(배포해도 안전), 개발 전용 추가분 | 백엔드가 있을 때 |
| `scripts/`, `.githooks/`, `.github/` | verify, audit-run, land, doctor와 hook 코드, git hooks, CI | 있음 |
| `docs/pmaster/` | pmaster 사용법: 뭐라고 말하거나 치나, 동작 방식, 설정, 만드는 파일 | 프로젝트의 문서 언어로 있음 |
| `docs/reference-code/`, `docs/experts/` | 스택마다의 관례, 단계마다의 관점 | 고른 것 |
| `templates/` | 다른 스택(Next.js) | 고르면 `web/`으로 |
| `examples/` | 기능 하나가 든 데모 프로젝트([examples/README.md](examples/README.md)) | 없음 |
| `docs/project/` | pmaster 자체의 초기 결정 | 없음 |
| `THIRD_PARTY_NOTICES.md` | 다른 프로젝트에서 가져온 스킬의 라이선스 | 있음 |

## 동작 방식

hook, 기획 단계, 스킬, 문서, Git 모드, verify의 자세한 내용: [docs/pmaster/how-it-works.ko.md](docs/pmaster/how-it-works.ko.md). 하고 싶은 일마다 뭐라고 말하거나 치면 되는지: [docs/pmaster/README.ko.md](docs/pmaster/README.ko.md).

## 기여자: 어디를 고치나

[CONTRIBUTING.md](CONTRIBUTING.md)부터 읽는다(준비, pull request가 통과해야 하는 검사, 보호 경로). 왜 이렇게 되어 있는지는 [기능마다 무엇을 왜 더했나](docs/wiki/features/built-features.md)와 [docs/project/adr/](docs/project/adr/)의 결정 기록에 있다.

| 바꾸려는 것 | 볼 곳 |
|---|---|
| 병렬 세션에 새 터미널 지원 | 파일 하나 `scripts/lib/terminals/<name>.mjs`(`name`, `order`, `detect(env)`, `open(ctx)`를 내보냄), 테스트는 `scripts/test/parallel-sessions.test.mjs` |
| 설정 추가 | `workflow.schema.json`과 `docs/pmaster/configuration.md`의 표를 같은 변경에서. `npm run check:config` |
| hook(무엇을 언제 막나) | `.claude/settings.json`과 `scripts/lib/`의 그 파일(`guard.mjs`, `plan-gate.mjs`, `docs-guard.mjs`, `stage-line.mjs`, `skills-hook.mjs`, `stop-hook.mjs`) |
| verify가 검사하는 것 | `scripts/lib/verify/` |
| 기본 스킬 | `.claude/skills/<name>/SKILL.md`, `SKILLS.md`의 그 줄, `scripts/check-skills.mjs`의 `BUILTIN` |
| 판정자 | `.claude/agents/judge.md` |
| 스택의 관례 | `docs/reference-code/<area>/<stack>/`(영어판만 둠) |
| 새 프로젝트에 들어가는 것 | `scripts/lib/install/` |
| README나 `docs/pmaster/` | 영어 파일 먼저, 그다음 `.ko.md`와 `.zh.md`. `npm run check:docs` |

`.claude/`, `.github/`, `.githooks/`, `scripts/`, `workflow.*.json`, `.gitleaks.toml`, `.gitleaksignore`는 보호 경로다. agent가 고치려 하면 Claude Code가 바뀌는 내용을 보여 주고 묻는다. 물을 수 없는 곳에서는 agent가 패치를 만들고 사람이 적용한다. agent의 파일 도구(Read, Grep, Edit, Write)는 `.env` 파일을 열지 않는다(`.env.example`은 된다. Bash 명령은 막지 않는다). 저장소에 일부러 올리는 `.env` 파일은 `committedEnvFiles`에 적고, 사람만 커밋한다.

## Agent

주 대상은 Claude Code다. Codex CLI에서도 쓸 수 있다. `codex`로 프로젝트를 열고 `/hooks`에서 `.codex/hooks.json`의 hook을 한 번 신뢰하면(그 파일이 바뀔 때마다 다시) 같은 guard, plan gate, docs guard, 단계 줄, Stop hook이 돌고 스킬과 judge도 같다. 신뢰하지 않으면 Codex가 말없이 hook을 건너뛰고, 그때는 `scripts/verify`가 거절한다. 다른 점은 `docs/pmaster/how-it-works.ko.md`에 있다. 그 밖의 agent는 `AGENTS.md`를 읽고 `scripts/verify`, git hooks, CI에서 같은 판정을 받지만 hook은 없다.

## 한계

- agent 쪽 hook(guard, plan gate, docs guard)은 도구 호출과 명령을 글자로 읽는다. guard는 보호 경로에 대한 셸 파일 명령(`sed -i`, `cp`, `mv`, `rm`)과 MCP 도구 경로도 보지만, `node -e`, `python -c`, 스크립트 파일처럼 코드가 직접 쓰는 것은 못 본다. 자율 작업이 다른 서비스의 도커 컨테이너와 볼륨을 멈추거나 지우지 못하게 하는 것도 같은 방식이다. 스크립트 안의 `docker` 명령이나 볼륨 안의 데이터를 바꾸는 명령은 막지 못하므로, 잃으면 안 되는 DB는 백업해 둔다. plan gate와 docs guard는 파일 도구(Edit, Write), 셸 리디렉션(`>`), `tee`만 본다. `sed -i`, `cp`, `mv`, `rm`, 코드, MCP 도구로 바꾸면 통과한다. 실제로 강제하는 것은 git hooks, CODEOWNERS, 브랜치 보호, CI다. GitHub이 없는 저장소(원격 없음, 브랜치 보호 없음)에서는 hook, git hooks, 로컬 `scripts/verify`만 적용된다.
- 보호 소스 파일을 Edit·Write로 고치면 막지 않고 Claude Code 허락 창으로 묻는다. 사람이 diff를 읽고 답하며, 창이 없는 모드에서는 막고 사람이 `! git apply`로 적용한다. 승인 기록을 두지 않으므로 AI가 승인을 꾸밀 수 없다.
- plan gate는 `TASKS.md`에 기능 작업이 In Progress일 때만 동작하며(pmx-run이 먼저 그렇게 둔다), 승인 줄이 기록됐는지를 본다. 그 줄은 사람이 승인한 뒤 agent가 쓰므로 승인을 기록할 뿐 증명하지는 않는다. 디자인도 같다. 승인 줄에 시안의 지문이 있어 나중에 바뀐 것은 알지만, 시안이 부르는 디자인 폴더 밖의 파일이 바뀐 것은 모른다. `apps`에 없는 폴더의 화면 코드는 막지 않는다.
- `.pmaster/state/`(반복 횟수, red 실행, 읽은 문서)는 git에 없어서 guard만 보호한다.
- `TASKS.md`에서 작업을 Completed로 옮기는 것은 hook이 확인하지 않는다. pmx-run은 VERIFIED 뒤에만 옮기고, CI가 verify를 다시 돌린다. `git.autoCommit: false`(기본)에서는 사람이 출력된 커밋을 순서대로 실행하는지 아무것도 확인하지 않는다. pull request나 main에 오는 커밋은 CI가 red 검사를 다시 돌린다.
- 디자인과 구현 스크린샷은 agent가 비교하며, 픽셀 단위가 아니다.
- 테스트를 지우거나 승인된 acceptance 항목을 바꾸면 사람이 동의한 뒤에도 verify가 계속 실패한다. 사람이 그 검사가 실패한 채로 merge한다. 아직 예외 처리는 없다.
- `pmx-init --adopt`는 루트 `package.json`과 lock을 그대로 둔다. npm의 `check`, `test` 명령과 `./gradlew test`만 읽으므로, 다른 명령(pnpm, yarn, Maven, 다른 언어)은 답 파일의 `checks`에 직접 적는다. 미리 보기가 거부한 파일을 모두 보여 준다.
- hook은 루트 `.claude/settings.json`에 등록된다. 하위 폴더(예: `examples/example-domain`)에서 시작한 세션은 스킬과 judge agent는 찾지만 hook은 돌지 않는다. 저장소 루트에서 세션을 시작하고 `--root <folder>`를 넘긴다.
- agent 정의(`judge.md` 등)는 세션이 시작될 때 읽힌다. 바꾸면 다음 세션부터 적용된다.
- 스킬과 agent 파일은 Markdown이다. verify는 그 내용을 확인하지 않으며 사람이 검토한다.
- Self-correct는 verify의 실패 서명으로 실수를 묶는다. 식별자 이름이 들어간 린트·타입 오류는 식별자마다 서명이 달라서, 이름이 다른 반복은 같은 실수로 세지 않는다.
- 실수 기록(`.pmaster/mistakes.jsonl`)은 git에 없고 보호되지 않는다. 실수가 이미 강제되는지 판단하고 수단을 고르는 것은 agent의 판단이다. `scripts/prove-check`는 새 검사가 재현을 잡고 기준에서 통과한다는 것만 보여 준다. 원인을 겨누는지는 `chore(correct)` 커밋을 검토하는 사람이 본다.
- 병렬 세션: tmux와 Herdr 창은 개발 중 한 번 열어 확인했고, cmux는 문서대로 만들었을 뿐 실행해 보지 않았다. 자동 테스트는 가짜 터미널 프로그램을 쓴다.
- 교차 검토는 로컬 가짜 서버와 가짜 `codex`, `claude`로만 시험했고, 실제 외부 API로는 시험하지 않았다. Codex의 hook은 macOS에서 진짜 Codex CLI 0.163.0과 로컬 가짜 모델 서버로, 모델이 도구를 부르는 두 방식 모두 확인했고, 실제 모델을 쓰는 세션에서는 보지 않았다. 무료 등급은 보낸 내용을 학습에 쓸 수 있다. 개인 ChatGPT 계정도 "Improve the model for everyone" 설정을 끄지 않았으면 그렇다. 리뷰 중에 Codex가 다른 파일을 읽지 못하는 것은 macOS에서 Codex의 샌드박스 명령으로만 확인했고 실제 리뷰로는 보지 않았다.
- 스킬의 효과 측정과 자동 삭제는 아직 없다("스킬이 많으면 컨텍스트가 오염된다" 참고).

## 라이선스

MIT. [LICENSE](LICENSE) 참고. 다른 프로젝트에서 가져온 스킬은 원래 라이선스를 따른다: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
