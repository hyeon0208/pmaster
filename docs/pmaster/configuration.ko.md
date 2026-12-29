# 설정 (`workflow.config.json`)
<!-- updated: 2026-12-30 -->

언어: [English](configuration.md) | 한국어 | [中文](configuration.zh.md)

`npm run check:config`가 [`workflow.schema.json`](../../workflow.schema.json)과 견주어 검사한다. 모르는 키와 틀린 형식은 실패한다.

기능이 키를 더하면 같은 변경에서 schema와 이 표를 함께 고친다.

`$schema`는 편집기가 자동 완성, 설명, 경고에 쓸 schema를 가리킬 뿐이라 아래 표에 없다.

예전 키 `branchStrategy`, `mainAutoCommit`, `mainLanding`, `autoPush`(git 모드가 생기기 전)는 `check:config`에서 실패한다. 그때 똑같이 동작하는 `git` 블록과, 바꾸는 명령 `scripts/pmx-init --mode`를 보여 준다.

**AI가 어디까지 해도 되나.** 사람이 Claude Code와 Codex 밖의 터미널에서 `scripts/pmx-config ai`를 치면 질문 하나를 하고 아래 `git` 값을 정한다. 바뀐 것을 보여 주고 커밋할지 묻는다.

| 단계 | `aiLevel` | `needPR` | `autoCommit` | `autoPush` | `autoMerge` |
|---|---|---|---|---|---|
| 명령만 보여 주기 | `show` | 그대로 | `false` | `false` | `false` |
| 커밋까지 | `commit` | 그대로 | `true` | `false` | `false` |
| PR까지 | `pr` | `true` | `true` | `true` | `false` |
| 밤샘 자동 병합까지 | — | `true` | `true` | `true` | `true` |

- 어느 단계와도 맞지 않는 값은 직접 정한 설정으로 보인다. `mergeInto`는 바뀌지 않는다. `dev`이면 마지막 단계를 고를 수 없다. 자율 작업은 언제나 `main`에 머지하기 때문이다.
- 커밋에는 `workflow.config.json`만 들어간다. `mergeInto`가 PR만 받는 곳에서는 새 브랜치 `chore/ai-level-<단계>`에 커밋한다. 그곳에서 마음을 바꾸면 그 PR이 머지될 때까지 같은 브랜치에 다시 커밋한다. 고르기만 하고 커밋하지 않은 단계는 다른 단계를 고르면 아무것도 남기지 않는다. 다른 작업의 브랜치에 있거나 그 파일에 커밋하지 않은 다른 변경이 있으면 커밋하지 않고 명령을 보여 준다.
- `scripts/pmx-config auto`는 마지막 단계를 미리 골라 둔 같은 질문이다. `scripts/pmx-config auto on`과 `auto off`는 `git.autoMerge`만 바꾼다.
- 새 프로젝트는 설치 화면에서 묻는다. 답변 파일(`scripts/pmx-init --answers`, `--adopt`와 함께 쓸 때도)에는 `aiLevel`을 혼자 또는 `mergeInto`와 함께 적는다. 이 값은 프로젝트에 남지 않고 `git` 블록이 남는다. 답변 파일의 `auto`는 거절한다. 머지는 사람만 켠다.

**프로젝트를 GitHub에 올리기.** `scripts/pmx-config github [owner/name]`도 사람이 Claude Code와 Codex 밖의 터미널에서 친다. 저장소 만들기, 첫 업로드, 보호 규칙 가운데 남은 것을 한다.

- `origin`이 없으면 비공개와 공개 중에 묻고(Enter는 비공개) `<내 로그인>/<폴더 이름>`이나 적어 준 `owner/name`을 만든다. 그 전에 커밋에 비밀 값이 있는지 보고, 있거나 볼 수 없으면 아무것도 만들지 않는다.
- `main`이 이미 GitHub에 있으면 아무것도 올리지 않고 규칙만 건다. 규칙이 PR을 요구할지, 어떤 검사를 요구할지는 `git.needPR`과 GitHub에 있는 브랜치의 CI가 정한다. `mergeInto`가 `dev`이면 `dev`에도 규칙을 건다.
- 직접 만든 규칙은 그대로 둔다. 강제 push와 삭제만 막는 규칙만, `needPR`이 `true`가 되면 바꾼다. GitHub 무료 요금제의 비공개 저장소에는 규칙을 걸 수 없다. 그때는 그렇다고 말하고 정상으로 끝난다.
- 실패하면 같은 명령을 다시 친다. 남은 것부터 이어 간다. github.com에서만 된다.

| 키 | 형식 | 기본값 | 만든 기능 | 뜻 |
|---|---|---|---|---|
| `maxIterations` | 1 이상의 정수 | 3 | verify-loop | `scripts/verify`가 실패했거나 `.claude/settings.json`에 적힌 hook의 `timeout` 1분 전까지 끝나지 않았을 때 Stop hook이 멈춤을 연달아 막는 횟수. 그 뒤에는 멈춤을 허락하고 원인을 `progress.md`에 적는다. CI가 PR을 판정하는 곳에서는 Stop hook이 verify를 돌리지 않아 쓰이지 않는다 |
| `maxSameFailure` | 1 이상의 정수 | 3 | agent-flow | 같은 실패(검사나 완료 기준의 id와 이름순 첫 실패 테스트. 테스트 보고서가 없으면 숫자를 뺀 첫 오류 줄. 포트처럼 실행마다 바뀌는 숫자가 이름에 든 테스트는 매번 새 실패다)가 몇 번 되풀이되면 agent가 멈추고 시도한 것을 `progress.md`에 적나. 통과한 완료 기준이 늘면 다시 센다. 읽을 출력이 없는 실패(`<이름>: no output`)는 이 수의 두 배에서 멈춘다 |
| `git.mode` | `fast`, `team`, `custom` | `fast` | git-modes | 미리 정한 값의 이름. `fast`: 작업 브랜치에서 `main`으로, PR 없음. `team`(gitflow): 작업 브랜치에서 PR로 `dev`에, `main`은 사람이 배포할 때 옮김. 둘 다 AI는 커밋도 push도 하지 않는다. `custom`: 아래 네 값을 직접 정한다. 실제 동작은 값이 정하며, 값이 미리 정한 것과 다르면 `check:config`가 custom이라고 알려 준다(실패는 아님). `git` 블록이 없으면 `fast`처럼 동작한다. `scripts/pmx-init --mode <mode>`로 바꾼다(프로젝트 안에서도 됨. `custom`은 지금 값을 그대로 둠) |
| `git.mergeInto` | `main`이나 `dev` | `main` | git-modes | 끝난 작업을 합치는 브랜치. 작업 브랜치가 여기서 시작하고 verify가 이것과 견준다. 작업마다 자기 브랜치를 갖는다. 합치는 것은 언제나 사람이다: `scripts/land`가 보여 주는 명령이나 PR |
| `git.needPR` | boolean | `false` | git-modes | `true`: 사람이 머지하는 PR로만 `mergeInto`에 들어간다(`pmx-init --github`가 GitHub도 요구하게 함). PR 템플릿이 있는 프로젝트에서는 `scripts/land`에 그 템플릿으로 쓴 글이 필요하다(`--body .pmaster/pr/<task>.md`). `false`: 사람이 `git merge --ff-only`를 하고 push한다. pre-push는 `mergeInto`로 가는 그 fast-forward push를 허락한다(강제 push와 `main`·`dev` 가운데 다른 쪽은 안 됨) |
| `git.autoCommit` | boolean | `false` | git-modes | `false`: AI는 커밋하지 않는다(guard가 `git commit`, `cherry-pick`, `revert`, `am`을 막음). `scripts/land`가 작업 트리를 검증하고 사람이 칠 커밋을 보여 준다: 기준과 테스트 먼저(`test: <feature> acceptance criteria`), 그다음 변경. verify는 자기가 기록한 실패한 실행(`.pmaster/state/red.json`, 테스트 파일의 해시가 있음)으로 테스트가 먼저 실패했는지 확인한다. 바뀐 테스트는 구현 없이 다시 돌려 실패해야 한다. `true`: AI가 작업 브랜치에 커밋한다 |
| `git.autoPush` | boolean | `false` | git-modes | `true`: AI가 작업 브랜치를 push하고, `needPR`이면 PR을 연다. `false`: 명령을 보여 준다(guard가 `git push`와 `gh pr create`를 막음). `main`과 `dev`에는 절대 하지 않는다. `autoCommit`이 false이면 효과가 없다 |
| `git.autoMerge` | boolean | `false` | autonomous-work | `true`: 사람이 시작한 자율 작업(`/pmx-auto`)이 머지 조건을 모두 통과한 뒤 `main`에 머지할 수 있다. 내 폴더와 GitHub의 `main` 양쪽에서 켜져 있어야 한다. `false`: `/pmx-auto`가 시작하지 않는다. 자율 작업이 아니면 AI는 절대 머지하지 않는다. AI는 이 값을 바꿀 수 없다. 이 값을 바꾸는 PR은 머지 관문이 거절한다. `scripts/pmx-config ai`나 `auto`로 바꾼다 |
| `auto.parallel` | 1~4의 정수 | 2 | split-work-run | 자율 작업(`/pmx-auto`)이 서로 겹치지 않는 작업(`TASKS.md`의 `files`, `feature`, `depends`로 봄. files가 없는 작업은 혼자 만듦)을 몇 개까지 함께 만드나. 어느 쪽이든 머지는 하나씩 한다. 1이면 하나씩 만든다. 시작 화면이 이 수와 짝을 보여 주고, 사람이 한 번만 쓸 다른 수를 말할 수 있다. 폴더가 나눠 주지 않는 것(정해진 포트, DB)을 작업들이 함께 쓰거나 설치 스크립트가 git 설정을 바꾸는 프로젝트는 1로 둔다: git 설정은 폴더들이 함께 쓰므로, 그 단계가 끝나고 되돌릴 때까지 다른 작업도 바뀐 값을 본다 |
| `sessions.newTerminal` | boolean | `true` | parallel-sessions | `true`: `scripts/pmx-session open <task>`가 작업의 worktree에서 `claude`를 새 터미널 세션(tmux, Herdr, cmux)으로 시작한다. `false`이거나 모르는 터미널이면 칠 명령을 보여 준다 |
| `sessions.closeWhenDone` | boolean | `false` | parallel-sessions | `false`: `claude`가 끝나도 중요한 것이 있을 수 있어 창을 남긴다. `true`: 창을 닫는다 |
| `design` | `ai`나 `none` | `ai` | agent-flow | 화면 기능 전의 디자인 단계. `ai`: agent가 HTML 페이지를 쓴다. `pen`은 아직 안 된다 |
| `docsLanguage` | `en`, `ko`, `zh` | `en` | pmx-init | 프로젝트 문서(PRODUCT.md, intent, progress, TASKS, PLAN)와, `/pmx-status`, 세션 시작 요약, 자율 작업(`/pmx-auto`의 시작 화면, 진행 상황, 보고서, PR 글)이 보여 주는 말의 언어. 규칙 파일(AGENTS.md)과 스킬은 받은 그대로다. `TASKS.md`의 제목과 필드 이름은 `scripts/verify`가 읽으므로 영어로 둔다 |
| `selfCorrect.threshold` | 2 이상의 정수 | 2 | self-correct | 한 프로젝트에서 서로 다른 작업 몇 개가 같은 실패로 끝나면 `pmx-correct`가 그것을 검사나 지침 한 줄로 바꾸나(`scripts/mistakes due`) |
| `selfCorrect.userThreshold` | 1 이상의 정수 | 1 | self-correct | 지킬 규칙을 사람이 몇 번 말하면 `pmx-correct`가 움직이나 |
| `selfCorrect.autoApply` | boolean | `true` | self-correct | 보호되지 않은 수정은 바로 적용한다. 보호된 것(스크립트, lint, Konsist, 스킬)은 언제나 사람이 `! git apply`로 적용하는 패치다 |
| `crossReview.enabled` | boolean | `false` | cross-review | `true`: gitleaks 검사 뒤, 설정한 검토자가 `pmx-review`(`scripts/review`: 승인 전 계획과 코드 변경)와 자율 작업에서 자리를 맡는다. 검토자끼리는 서로 보지 못하고, 실패한 검토자는 Claude 하위 에이전트가 대신하며 이름이 남고, 메인 모델이 받아들인 것과 거절한 것을 `product/features/<slug>/cross-review.md`에 적는다. `scripts/cross-review`는 지금도 모두에게 한꺼번에 보낸다. `false`(또는 블록 없음): 아무것도 보내지 않는다. 터미널에서 `scripts/pmx-config cross-review`로 바꾼다. API 키는 git이 무시하는 `.env`에 둔다(그것이 없는 worktree에서는 메인 체크아웃의 `.env`) |
| `crossReview.reviewers` | 배열 | `[]` | cross-review | `{ name, provider, model, keyEnv?, baseUrl? }`. provider는 `gemini`, `openrouter`, `groq`, `codex`, `openai-compatible`. 개수 제한은 없다. 무료 요금제는 보낸 내용을 학습에 쓸 수 있다(Gemini 무료는 씀). Codex를 쓰지 않기로 한 사람에게는 여기에 적은 Codex도 부르지 않는다(아래) |
| `review.reviewers` | 1~5의 정수나 `{ min, max }` | — | one-reviewer-default | `/pmx-run`이나 `/pmx-auto`를 시작할 때 사람이 수를 말하지 않으면 `pmx-review`(`scripts/review`)와 자율 작업이 검토자를 몇 명 쓰나. 정하지 않으면 1명, 위험한 작업은 2명, 큰 변경이면 3명. 위험한 작업은 머지를 정하거나 막는 코드(자율 작업 실행기, guard, verify, land, CI 설정), 로그인, 권한, 결제, 비밀 값, DB다. 바뀐 파일의 경로나, 변경이 그 기능의 progress.md에 더한 `- <date> risky: <why>` 줄로 안다. 여기에 정한 수는 위험한 작업에도 쓴다. 범위를 적으면 작업의 크기가 그 안에서 고른다(아주 작음 1, 작음 2, 보통 3, 큼 4, 화면이 있는 큰 작업 5. 범위를 벗어나면 가까운 끝). 예전 버전의 인원으로 하려면 `{ "min": 1, "max": 5 }`로 둔다. 모든 관점은 언제나 누군가 맡고, 검토자가 적으면 한 명이 여러 관점을 본다. 검토자가 1명인 코드 리뷰는 Claude가 하므로, `crossReview`의 모델과 사람의 Codex는 2명부터 자리를 맡는다. 자율 작업에서는 승인한 수, 범위, 기본값이 머지 관문의 검토자 수도 정한다 |
| `verify.parallel` | 1~16의 정수나 `"auto"` | 1 | verify-parallel | `scripts/verify`가 완료 기준을 한꺼번에 몇 개 돌리나. `"auto"`: CPU 코어마다 하나, 많아야 6개. 기준들이 포트, DB, 빌드 폴더 같은 것을 함께 쓰면 1로 둔다 |
| `verify.alone` | `feature/id`나 `feature/*`의 배열 | `[]` | verify-parallel | `verify.parallel`이 1보다 클 때도 옆에 다른 기준 없이 혼자 도는 기준(예: 시간을 재는 것) |
| `adopted` | `true` | — | adopt-root-package | `scripts/pmx-init --adopt`가 적는다. 이런 프로젝트에서는 pmaster의 맨 위 스크립트와 `scripts/lib/`만 보호한다(앱의 다른 `scripts/` 파일은 고칠 수 있고, CODEOWNERS는 pmaster의 스크립트를 하나씩 적음). `scripts/verify`는 설정 검사와 문서 검사를 앱의 것인 루트 `package.json`을 거치지 않고 바로 돌린다 |
| `committedEnvFiles` | `[".env.prod"]` | — | adopt-followup | 프로젝트가 일부러 커밋하는 `.env` 파일. 루트에서의 경로로 적는다. 사람이 커밋하면 `.githooks/pre-commit`과 `scripts/check-secrets`를 통과한다(프로젝트의 `.gitleaks.toml`은 그대로 적용됨). Claude Code(`CLAUDECODE`가 있음)나 Codex(`CODEX_THREAD_ID`가 있음)에서 한 커밋은 거절하고, guard는 이 표시를 지우는 명령을 거절한다. guard는 agent의 Read, Grep, Edit, Write 도구를 모든 `.env` 파일에서 막고 이름을 댄 `git add`를 거절한다. 그것을 읽거나 쓰는 Bash 명령(`cat`, `echo >>`, `cp`)과 `git add -A`는 막지 못한다. 다른 `.env` 파일은 계속 거절한다 |
| `checks` | `{name, cwd, command, paths, needs?}`의 배열 | — | pmx-adopt | 이미 있던 프로젝트의 테스트와 검사 명령(`scripts/pmx-init --adopt`가 초안을 씀). 적으면 `scripts/verify`가 앱의 기본 검사(예: `web-check`, `backend-test`) 대신 이것을 돌린다: 바뀐 경로가 `paths`와 맞으면(`dir/`은 그 폴더, `./`는 모든 파일로 루트에 있는 앱에 씀. 나머지는 똑같은 경로) `cwd`에서 `command`를 돌리고, `--all`이면 언제나 돌린다. `[]`이면 어느 앱의 검사도 돌리지 않는다: 명령이 있는 앱이 없을 때 adopt가 이렇게 적고, `scripts/verify`가 매번 그 앱들의 이름을 알린다. `needs`는 있어야 하는 명령이다. `npm`은 `cwd`의 `node_modules`도 있어야 한다. 루트 검사, `reference-versions`, Terraform, 비밀 값 검사는 그대로다 |
| `apps` | `{path, stack, roles, structure?}`의 배열 | 새 프로젝트는 고른 앱, 연결한 프로젝트는 찾아서 승인받은 앱 | app-folders | 프로젝트의 앱. 따로 배포하는 것마다 하나씩이다. 예: `[{ "path": "web", "stack": "react-vite", "roles": ["screen"] }, { "path": "backend", "stack": "spring-boot", "roles": ["server"] }]`. `path`: 프로젝트 루트에서의 폴더(글자, 숫자, `.` `_` `@` `-` `/`)이고, 앱이 루트에 있으면 `"."`. `stack`: 레퍼런스 폴더와 기본 검사를 고른다. `react-vite`와 `nextjs`는 `<폴더>-check`(`npm run check`), `spring-boot`는 `<폴더>-test`(`./gradlew test`). `/`는 `-`가 되고 루트의 앱은 `app`이다. `roles`: `screen`, `server` 또는 둘 다. `structure`: `spring-boot` 앱에만 있고 `feature-layered`, `hexagonal`, `layered` 가운데 하나로, 새 프로젝트를 만들 때 고른 폴더 구조다. `scripts/pmx-init`이 적고 업데이트와 `--adopt`는 더하지 않는다. 기록일 뿐이라 바꿔도 코드가 옮겨지거나 지침과 검사가 바뀌지 않는다. 파일은 그것을 담은 가장 깊은 폴더의 앱에 속한다. 서버 앱이 바뀌면 npm 스크립트 `check:api`가 있는 화면 앱마다 그것도 돌린다. 다만 그 앱의 `check`가 같은 verify에서 돌면서 `npm run check:api`를 부르면 뺀다. npm workspace의 앱은 맨 위의 `node_modules`를 쓴다. 검사, 리뷰, 스킬은 `node scripts/lib/apps.mjs`로 이 목록을 읽는다. 적힌 앱에 폴더나 빌드 파일이 없거나, 프로젝트 밖으로 나가는 링크이거나, `path`가 폴더의 진짜 이름이 아니면(링크, 또는 `web`을 `Web`으로) `scripts/verify`가 실패한다. 어느 검사도 보지 않는 앱은 매번, 목록에서 뺐는데 폴더가 남은 앱은 뺀 그 변경에서 알린다. `stack` 대신 쓰는 것이라 이것을 적으면 `stack`을 지운다. 둘 다 있으면 실패한다. `apps`가 없는 프로젝트는 `stack`과 만들 때의 폴더로 전처럼 동작한다 |
| `stack.backend`, `stack.frontend` | 문자열 | — | agent-flow | `apps`가 없는 프로젝트에만 쓴다. 레퍼런스 폴더를 고르는 스택 이름이다. 빌드 파일과 맞아야 하고, 다르면 `scripts/verify`가 실패한다. `scripts/pmx-init --adopt`는 `apps`를 적고, 답변 파일에 `frontend`와 `backend`가 있고 `apps`가 없을 때만 `stack`을 적는다. `backend: "nextjs"`(연결한 프로젝트만)는 서버 코드가 Next.js 앱 안에 있다는 뜻이다: `be-feat`가 그곳에서 일하고, 두 단계 모두 `docs/reference-code/frontend/nextjs/`와 백엔드, 보안, 프론트엔드 가이드를 읽는다. 전에 연결한 프로젝트는 `pmx-init.answers.json`의 `frontend`와 `backend`를 `"nextjs"`로 고치고 커밋한다. 다음에 `/pmx-update`로 가져오는 릴리스가 스킬, 가이드, 이 설정을 더한다. 이미 가진 릴리스로 업데이트하면 아무 일도 하지 않는다 |

## 내 설정 (`~/.config/pmaster/config.json`)

프로젝트가 아니라 사람마다 둔다(`$XDG_CONFIG_HOME`이 있으면 `$XDG_CONFIG_HOME/pmaster/config.json`). 손으로 고치지 않는다.

| 키 | 적는 것 | 뜻 |
|---|---|---|
| `projectsDir` | `scripts/pmx-init` | 새 프로젝트를 만드는 기본 폴더 |
| `subscriptionReviewers` | Claude Code에서 고른 답 | 프로젝트마다: 리뷰가 내 Codex(ChatGPT 구독)를 써도 되나. AI는 적을 수 없다 |
| `subscriptionReviewers`의 `claude` 칸 | 사람이 돌리는 `scripts/pmx-config reviewer` | 프로젝트마다: Codex에서 여는 리뷰가 내 Claude(Claude 구독)를 써도 되나. AI는 적을 수 없다 |

Codex가 API 키가 아니라 ChatGPT로 로그인돼 있으면(`codex login status`), 작업을 시작할 때 프로젝트마다 한 번 Codex를 쓸지 묻는다. 질문에는 무엇이 OpenAI로 가는지, 개인 계정의 데이터는 학습에 쓰일 수 있다는 것과 끄는 곳, 무엇을 쓰는지가 있다. 쓴다고 답하기 전에는 아무것도 보내지 않는다. 답은 그 프로젝트의 모든 worktree에서 쓰인다. `/pmx-auto`만 쓰면 아무도 묻지 않으므로, AI에게 `scripts/review subscription`을 돌리라고 한다.

- Codex 쓰기: 검토자가 2명 이상인 리뷰에서 한 자리를 맡는다. 설치되지 않았거나, 로그아웃됐거나, 한도를 넘었거나, 느리면 Claude가 대신하고 이유가 기록에 남는다. `scripts/review`의 제한 시간은 2분이고 `CROSS_REVIEW_TIMEOUT_MS`로 바꾼다.
- Codex 쓰지 않기: 프로젝트의 `crossReview.reviewers`에 있는 Codex도 나에게는 부르지 않는다. 이 파일을 읽을 수 없으면 Codex를 부르지 않는다.
- 바꾸려면 AI에게 `scripts/review subscription --again`을 돌리라고 한다. Codex가 로그아웃돼 있어도 된다. 자율 작업 한 번만 빼려면 시작할 때 "Codex 없이"라고 말한다.
- 리뷰하는 동안 Codex는 받은 폴더와 시스템 파일만 읽을 수 있다. 내 `config.toml`을 쓰지 않으므로 거기에 정한 모델도 쓰지 않는다. Codex는 전역 `~/.codex/AGENTS.md`와 스킬의 이름, 설명, 파일 경로를 스스로 덧붙여 보낸다. 앞의 것을 막는 설정은 찾지 못했다. 스킬 목록을 막는 설정(`skills.include_instructions`)은 Codex 소스에 있지만, 0.163.0에서 확인하지 않아 pmaster는 쓰지 않는다.

**Codex에서 여는 리뷰의 Claude.** 거기서 검토자는 Codex 하위 에이전트다. Claude 구독이 로그인돼 있으면 `scripts/review`가 켤 수 있다고 프로젝트마다 한 번 알린다. Claude Code와 Codex 밖의 터미널에서 `scripts/pmx-config reviewer`를 돌린다. 무엇이 Anthropic으로 가는지, 개인 계정의 데이터는 학습에 쓰일 수 있다는 것, 무엇을 쓰는지를 먼저 보여 준다. `y`만 켜는 답이고, 바꾸려면 다시 돌린다. 그 전에는 Claude로 아무것도 가지 않는다.

- Claude는 검토자가 2명 이상인 리뷰에서 한 자리를 맡는다. 코드에서 문제를 찾는 자리는 맡지 않는다. 빈 폴더에서 도구 없이 돌고 API 키를 받지 않는다.
- 설치되지 않았거나, 로그아웃됐거나, API 요금으로 로그인됐거나, 한도를 넘었거나, 느리면 Codex가 대신하고 이유가 기록에 남는다.
- 변경에 비밀 값이 있거나 그것을 찾을 `gitleaks`가 없으면 아무것도 보내지 않는다.
