# 서비스 위키

<!-- pmaster:docs-index -->

`npm run docs:index`가 문서마다 제목과 description을 모아 만든다. 손으로 고치지 않는다.

## 서비스 한눈에 보기 (overview.md)

아직 없음.

## 정책 (policy/)

아직 없음.

## 기능 (features/)

아직 없음.

## 화면 (screens/)

아직 없음.

## 구조 (architecture/)

아직 없음.

## 운영 (operations/)

아직 없음.

## 결정 요약 (decisions/)

아직 없음.

## 배운 점 (lessons/)

아직 없음.

## 아직 위키로 옮기지 않은 주제 문서 (지금 어떻게 동작하나)

| 문서 | 언제 읽나 |
|---|---|
| [자율 작업 (/pmx-auto)](../topics/autonomous-work.md) | Read when changing autonomous work (/pmx-auto): the runner, its merge gate, reviewers, frozen tools, hooks or report. |
| [pmaster 새 버전 가져오기(pmx-update)](../topics/pmx-update.md) | Read when changing how a connected project takes a new pmaster release (/pmx-update), its record .pmaster/installed.json, or the session-start release notice. |
| [보호 파일 변경 허락 창](../topics/protected-approval.md) | Read when changing how the agent's edit of a protected file is put to Claude Code's permission prompt, or what stays blocked. |
| [작업 목록과 이어 하기 (/pmx-status)](../topics/status-and-resume.md) | Read when changing /pmx-status, the stage computed for a task, the session-start summary or how "이어서 해줘" resumes work. |

## 결정 기록 (왜 그렇게 골랐나)

| 문서 | 언제 읽나 |
|---|---|
| [0001 리뷰 기록 파일 이름은 cross-review.md 그대로 둔다](../adr/0001-review-record-file-name.md) | Read when you wonder why reviews are still recorded in cross-review.md, or want to rename it. |
| [0002 자율 작업의 머지 검토자 수는 사람이 승인한 범위에서 정한다](../adr/0002-autonomous-review-count-from-range.md) | Read when you wonder why autonomous work no longer needs three or five reviewers to merge, or want to change the reviewer count rule. |
| [0003 문서를 읽었는지는 세션 대화 기록으로 판단한다](../adr/0003-docs-read-from-transcript.md) | Read when you wonder why the docs guard reads the Claude Code transcript instead of keeping its own read records, or when Claude Code's transcript format changes. |
| [0004 같은 실패 연속 횟수는 verify 증거에서 센다](../adr/0004-same-failure-count-from-evidence.md) | Read when you wonder why the same-failure STOP is counted from .pmaster/evidence results and not from attempts.json or the mistake log, or want to change how it is counted. |
| [0005 /pmx-status는 프롬프트 hook이 모델 없이 답한다](../adr/0005-status-answered-by-prompt-hook.md) | Read when you wonder why /pmx-status is answered by the prompt hook without the model and why the session-start summary comes from skills-hook.mjs, or want to move them into hooks of their own. |
| [0006 작업 단계는 기록에서 계산한다](../adr/0006-stage-from-records.md) | Read when you wonder how /pmx-status and resume compute the stage of a task, why pmx-run records a judge line, or want to change a stage rule. |
| [0007 보호 파일 변경은 Claude Code 허락 창으로 묻고 승인 기록을 두지 않는다](../adr/0007-protected-edits-asked-in-claude-code-prompt.md) | Read when you wonder why a protected file edit goes to Claude Code's permission prompt and no approval record is kept, or want to change how protected changes are approved. |
| [0008 다른 브랜치의 진행 중 작업은 hook이 남긴 기록으로 찾는다](../adr/0008-active-task-record.md) | Read when you wonder how /pmx-status and resume find a task on another branch, why the prompt hook writes a record in the git folder, or why stage-from-structured-records and model-free resume phrases were kept as they are. |
| [0009 연결된 프로젝트는 pmaster 파일마다 지문을 남긴 기록으로 업데이트한다](../adr/0009-update-record.md) | Read when you wonder why connected projects keep .pmaster/installed.json with a hash per pmaster file, why it is force-added to git, or want to change how pmx-update tells a project's own change from pmaster's. |
| [0010 pmaster 업데이트 반영은 새 버전 코드가 하고, 사람은 허락 창에서 승인한다](../adr/0010-update-apply-asked-in-prompt.md) | Read when you wonder why applying a pmaster update needs the preview's digest and Claude Code's permission prompt, why the update code comes from the new release, or want to change who may apply an update. |
| [0011 pmaster 업데이트 반영은 사람이 자기 터미널에서 한다](../adr/0011-update-applied-in-persons-terminal.md) | Read when you wonder why a pmaster update is applied by a person in their own terminal and not through Claude Code's permission prompt, or want to change who may apply an update. |
| [0012 릴리스 태그는 프로젝트에 등록된 열쇠의 서명이어야 한다](../adr/0012-release-tags-signed-by-registered-key.md) | Read when you wonder why pmx-update checks a release tag's signature only once a key is registered, where the trusted keys live, or want to change the signing policy. |
| [0013 pmx-init 프로젝트의 .gitignore도 pmaster 블록을 가진다](../adr/0013-gitignore-block-in-init-projects.md) | Read when you wonder why a pmx-init project's .gitignore has a pmaster block, how projects made before it get one, or want to change what the block holds. |
| [0014 기준 내용은 옛 릴리스의 자기 planner가 낸다](../adr/0014-old-release-plans-itself.md) | Read when you wonder why pmx-update runs an older release's own planner in a child process, what --dump-plan promises to later releases, or which commits may be run. |
| [0015 pull request를 쓰는 프로젝트는 CI가 판정한다](../adr/0015-ci-judges-pull-requests.md) | Read when you wonder why projects with pull requests have no judge agent, why the CI job "Verify (base checks)" is not a required check, or want to change who gives the completion verdict. |
| [0016 출력 없는 실패는 따로, 두 배 상한으로 센다](../adr/0016-no-output-failure-counted-apart.md) | Read when you wonder why a failure that prints nothing has the signature "<name>: no output", stops only at twice maxSameFailure and makes no mistake-log line, or want to change how such failures are counted. |
| [0017 이슈·PR·릴리즈 템플릿은 pmaster가 계속 관리한다](../adr/0017-github-templates-stay-managed.md) | Read when you wonder why the issue, pull request and release templates in .github/ stay managed by pmaster over updates, how a project's own template is told apart, or want to change who owns them. |
| [0018 CI가 판정하는 곳에서는 전체 검사를 되풀이하지 않는다](../adr/0018-ci-instead-of-repeated-checks.md) | Read when you wonder why autonomous work runs no frozen checks where CI judges, does not wait for main's CI, merges very small changes without a reviewer, or why the Stop hook runs no verify in those projects. |
| [0019 전체 테스트가 통과시킨 완료 기준은 다시 돌리지 않는다](../adr/0019-suite-results-reused-for-acceptance.md) | Read when you wonder why an acceptance item in pmaster says it used the test suite's result, when verify runs it anyway, or why the example-domain and pmx-init checks are in projects.yml. |
| [0020 재개는 봉인한 상태로만 이어 간다](../adr/0020-resume-from-sealed-state.md) | Read when you wonder why /pmx-auto resume does not trust run.json, why the runner pushes a hash to refs/pmx-auto/ at each save, why a run without that record cannot be resumed, or want to change what a resume checks. |
| [0021 구독 중인 Codex에는 사람이 답한 뒤에만 코드를 보낸다](../adr/0021-code-to-openai-after-persons-answer.md) | Read when you wonder why reviews ask before they use the person's Codex, why only the hook saves that answer, what Codex may read during a review, or want to add another AI as a reviewer. |
| [0022 검토자는 기본 1명이고 위험한 작업만 2~3명이다](../adr/0022-one-reviewer-by-default.md) | Read when you wonder why one reviewer looks at a change by default, why risky work gets two or three, how risky work is told, or want to change the reviewer count rule. |
| [0023 자율 작업은 커밋을 따로 만든 저장소에서 판정한다](../adr/0023-judged-in-a-repository-of-its-own.md) | Read when you wonder why autonomous work judges commits in a repository of its own, why the checks and reviewers have no git worktree, why a shallow or partial clone cannot be used, or want to change where the runner reads a commit. |
| [0025 guard는 명령을 두 번 읽는다](../adr/0025-guard-reads-commands-twice.md) | Read when you wonder why the guard reads every shell command twice, which grouped or wrapped forms it still cannot read, or want to change how it parses commands. |
| [0026 설정 화면 도구는 저장소에 사본으로 둔다](../adr/0026-wizard-screen-tool-kept-as-copy.md) | Read when you wonder why the pmx-init wizard's screen tool (@clack/core) is a copy in scripts/lib/install/screen/vendor/ and not a dependency, or want to update or replace it. |
| [0027 한 실행기가 겹치지 않는 작업을 함께 만들고 하나씩 머지한다](../adr/0027-one-runner-several-leaders.md) | Read when you wonder why autonomous work makes at most two tasks at the same time in one runner, how it tells which tasks overlap, why merges keep their turn, why nobody is held when the shared .git changed, or why the runner reaches origin from a repository of its own. |
| [0028 Next.js 앱에서는 지침을 경로로 고르지 않고 모두 읽는다](../adr/0028-nextjs-reads-every-guide.md) | Read when you wonder why be-feat and fe-feat always read the backend, security and frontend guides in a Next.js app, why there is no setting that picks guides by file path, or want to add one. |
| [0029 설치 기록의 지문에 `sha256:`을 붙여 적는다](../adr/0029-record-hashes-named-sha256.md) | Read when you wonder why the hashes in .pmaster/installed.json start with sha256:, why the secret check has no exception for that file, or want to change how the record is written. |
| [0030 서비스 위키는 종류별 폴더와 목차 하나로 둔다](../adr/0030-wiki-by-kind-of-page.md) | Read when you wonder why the service wiki has a folder per kind of page, why the docs index moved to docs/wiki/index.md, why an update stops at a project's own docs/wiki/, or want to change any of these. |
| [0031 받은 문서의 원본은 git에 올리지 않고, 승인받은 계획대로만 위키에 쓴다](../adr/0031-raw-documents-stay-out-of-git.md) | Read when you wonder why docs/raw/ is ignored by git, why some projects do not get that rule, why pmx-wiki writes without an intent and acceptance items, or want to change any of these. |
| [0032 자율 작업은 바뀐 git 설정을 되돌리고 계속한다](../adr/0032-changed-git-settings-are-put-back.md) | Read when you wonder why autonomous work puts changed git settings back and goes on, why a changed mark (git replace, grafts, attributes, shallow) still stops the run, why leaders have no .git of their own, or want to change either. |
| [0033 자율 작업은 main 보호 규칙 없이도 시작하고, 이 컴퓨터에서 검사한 변경은 CI를 기다리지 않는다](../adr/0033-main-rule-optional-and-ci-not-awaited.md) | Read when you wonder why autonomous work starts without a protection rule on main, merges while the pull request's CI still runs, reads main's CI by the names of its checks, or want to change any of these. |
| [0040 Next.js 새 프로젝트는 화면과 서버를 폴더로 나누고 파일 이름으로 역할을 말한다](../adr/0040-nextjs-screens-and-server-apart.md) | Read when you wonder why a new Next.js project has components/, server/, schemas/ and lib/ instead of features/, platform/ and shared/, why there is no index.ts, why both lint and server-only guard the server code, or want to change that structure. |

## 정책, 용어, 화면, 기획이 있는 곳

| 문서 | 위치 |
|---|---|
| 제품 정책 | [product/PRODUCT.md](../../product/PRODUCT.md) |
| 용어집 (용어와 코드 이름) | product/GLOSSARY.md: 아직 없음. |
| 화면 디자인 (기능마다 폴더 하나) | [frontend/design/](../../frontend/design/) |
| 기능별 기획 (기능마다 폴더 하나. 무엇을 왜 만들기로 했나. 끝났는지는 TASKS.md에 있다) | [product/features/](../../product/features/) |
