---
description: pmaster에 기능을 더한 순서와 이유. 만들 때의 기록이라 지금 동작은 구조 쪽과 코드가 맞고, 뒤에 바뀐 것을 확인한 줄에만 표시가 있다
---
# 만든 기능의 기록

pmaster의 기능마다 무엇을, 왜 더했고, 무엇이 나왔나. 만든 순서대로이고 번호는 pull request다.

**만들 때의 모습이다.** 뒤에 바뀐 것을 확인한 줄에만 "뒤에 바뀜"을 붙였다. 붙이지 않은 줄은 지금 코드와 다시 견주지 않았다. 지금 어떻게 움직이는지는 [목차](../index.md)의 구조 쪽, 무엇이 언제 바뀌었는지는 [CHANGELOG](../../../CHANGELOG.md)에 있다. 모든 기능이 있지는 않다.

| 기능 | 무엇 | 왜 | 결과 |
|---|---|---|---|
| verify-loop (#1) | `scripts/verify`, Stop hook, CI의 verify 작업 하나, 시범 `examples/example-domain` | AI가 "다 했다"고 하는 말은 증거가 아니다. 완료에는 AI가 쓰지 않은 검사가 필요하다 | 이 컴퓨터에서도 CI에서도 VERIFIED만 완료로 친다. 뒤에 바뀜: CI에는 기준 브랜치의 검사로 다시 판정하는 `Verify (base checks)`도 있다([0015](../../adr/0015-ci-judges-pull-requests.md)) |
| reference-code (#2) | `docs/reference-code/<area>/<stack>/`, verify의 버전 확인, 시험 단계의 Next.js | 관례를 한 곳에 두고 AI가 코드를 쓰기 전에 읽게 한다 | 빌드 파일의 버전이 레퍼런스와 어긋나면 verify가 실패한다 |
| agent-flow (#3) | guard hook, `judge` 에이전트, `audit-run`, `scripts/land` | 변경을 만든 쪽이 그 변경을 승인하면 안 된다 | VERIFIED, audit 통과, 독립된 판정이 모두 있어야 커밋하고 반영한다. 뒤에 바뀜: AI가 pull request를 열고 CI에 `Verify (base checks)`가 있는 프로젝트는 CI가 판정한다([0015](../../adr/0015-ci-judges-pull-requests.md)) |
| self-correct (#4, #5) | 실수 기록, `scripts/mistakes due`, `pmx-correct`, `scripts/prove-check` | 같은 실수를 두 번 고치게 하면 안 된다 | 되풀이된 실수와 사람이 말한 규칙이 증명된 검사나 지침 한 줄이 된다 |
| pmx-init (#6) | 마법사와 설치 프로그램 | 새 프로젝트에는 고른 스택과 스킬만 주고 hook은 켜 둔다 | 새 프로젝트는 첫 커밋부터 verify된다 |
| pmx-adopt (#7) | `scripts/pmx-init --adopt` | 이미 있는 프로젝트도 다시 쓰지 않고 같은 검사가 필요하다 | `AGENTS.md`, `CLAUDE.md`, `.gitignore`에 줄을 더하기만 하고 기존 코드는 건드리지 않는다 |
| fewer-interventions (#8, #9) | `mainLanding: pr`, `pmx-run`의 CI 기다리기 | 사람은 단계마다가 아니라 결과를 승인해야 한다 | 사람이 CI를 통과한 pull request를 머지할 때만 `main`이 움직인다. 뒤에 바뀜: 설정은 git-modes의 `git` 블록이 되었고, 사람이 켜고 시작한 [자율 작업](autonomous-work.md)은 스스로 머지한다. 창에서 CI를 기다리지 않는다([0069](../../adr/0069-answers-say-done-and-ci-is-not-awaited.md)) |
| oss-docs | 세 언어 문서, 더 엄격한 `check-docs`, 영어 규칙 파일, `check-private` | 공개하려면 누구나 따라 할 수 있는 문서가 있고 개인정보가 없어야 한다 | v1.0.0 |
| reference-en (#11) | 레퍼런스 지침은 영어로, 한국어는 `*.ko.md`로 남김 | 한국 밖의 기여자도 관례를 읽는다 | `check-docs`가 `.ko.md`마다 영어 원본과 견준다. 뒤에 바뀜: ai-docs-english가 번역본을 없앴다 |
| docker-terraform | `compose.yaml` + `compose.override.yaml`, Terraform 모듈과 환경 | 명령 하나로 앱 전체가 떠야 하고, 환경은 값만 달라야 한다 | 개발은 `docker compose up`, 배포는 `scripts/compose-deploy`. `infra/environments/dev/`와 `prod/` |
| git-modes (#14) | `git` 블록 하나(`mode`, `mergeInto`, `needPR`, `autoCommit`, `autoPush`), `scripts/pmx-init --mode` | 설정 하나만 읽고 누가 커밋하고 push하고 머지하는지 알아야 한다 | 기본값에서 AI는 커밋도 push도 하지 않고, `scripts/land`가 명령을 보여 준다 |
| skill-chain (#13, #15) | 보이는 스킬은 `pmx-run`뿐, 기획 단계의 연결, plan gate, 단계 줄, 겹치는 스킬 검사 | 스킬 설명이 많으면 문맥이 어지럽고, 코드는 승인된 기획을 기다려야 한다 | 단계 스킬은 경로로 읽고, 승인 전에는 `product/` 밖의 코드를 막는다. pmaster 저장소에서는 `pmx-start`와 `pmx-adopt`도 보인다([0004](../../project/adr/0004-built-in-skills-off-and-read-by-path.md)) |
| parallel-sessions (#17) | `scripts/pmx-session plan/open/results`, `scripts/lib/terminals/`의 터미널 | 서로 상관없는 작업은 부딪히지 않고 함께 할 수 있다 | 작업마다 worktree와 tmux, Herdr, cmux 가운데 하나의 새 세션을 열고, 커밋 명령은 끝에 모은다 |
| cross-review (#16) | `scripts/cross-review`, `scripts/pmx-config cross-review` | 한 모델의 판단이 놓친 것을 다른 모델이 볼 수 있다 | 기본은 꺼짐. 검토자끼리는 서로의 의견을 보지 않고, 주 모델이 지적마다 정한다. 뒤에 바뀜: review-unify가 검토를 하나로 묶었다 |
| review-unify | 기획과 코드를 함께 맡는 `pmx-review`, `scripts/review`, `scripts/lib/review/lineup.mjs`, `review.reviewers` | 검토가 두 곳으로 나뉘어 있었고, 바깥 모델의 키가 실패하면 검토자가 0명이 되었다 | 시작할 때 한 번 정하는 최소~최대 범위, 그 안에서 크기가 인원을 고름, 모든 관점을 맡는 전문가 페르소나, 처음부터 다시 보는 자리, 바깥 모델이 못 채운 자리는 Claude가 채움. 자율 작업의 머지 관문도 같은 범위를 쓴다. 뒤에 바뀜: 수를 정하지 않았을 때의 기본값은 one-reviewer-default |
| one-reviewer-default | `scripts/lib/review/lineup.mjs`의 `riskyPath`, progress.md의 `risky:` 줄, `reviewers: default` | 작은 작업이 검토자 여럿을 기다렸다 | 사람이 수를 말하지 않으면 1명, 위험한 작업은 2명이나 3명. 사람이 말한 수가 늘 이긴다([0022](../../adr/0022-one-reviewer-by-default.md)) |
| split-work, 1단계 | `pmx-plan` 9a 단계, `scripts/pmx-session plan`의 머지 순서, `scripts/pmx-session prs` | 큰 변경이 긴 작업 하나로 돌았고, 어느 pull request를 먼저 머지할지 알려 주는 것이 없었다 | 코드를 쓰기 전에 나눈 작업, 파일, 머지 순서를 보여 주고, pull request를 그 순서로 보여 준다. 2단계는 split-work-run |
| split-work-run (T-106) | `auto.parallel`, `scripts/lib/auto/order.mjs`, `shared-git.mjs`, `origin.mjs` | `/pmx-auto`는 두 작업에 겹치는 것이 없어도 앞 작업의 CI와 검토를 기다린 뒤에야 다음을 시작했다 | 겹치지 않는 작업을 실행기 하나가 2개까지 함께 만들고, 같은 관문을 거쳐 하나씩 머지한다. 시작 화면이 어느 것이 함께 도는지, 나머지는 왜 아닌지 보여 준다([0027](../../adr/0027-one-runner-several-leaders.md)) |
| docs-guard (#18) | 문서 guard hook, 자동으로 만드는 `docs/INDEX.md`, 한 쪽짜리 `PLAN.md` | `CLAUDE.md`에 문서 본문을 넣으면 문맥이 찬다. 필요한 것은 변경에 필요할 때 읽어야 한다 | 필요한 문서를 그 세션에서 읽기 전에는 변경을 막는다. 뒤에 바뀜: 목차는 wiki-frame이 `docs/wiki/index.md`로 옮겼다 |
| ai-docs-english | `*.ko.md` 레퍼런스 지침을 없앰. `check-docs`가 pmaster의 `docs/reference-code/`에서 번역본을 거절함 | 그 지침은 AI만 읽고 AI는 영어를 읽는다. 바꿀 때마다 두 번 써야 했다 | 지침마다 영어 파일 하나. README, how-it-works, documents의 번역은 남는다 |
| service-wiki의 묻기 (T-134) | `/pmx-ask`, `.claude/agents/pmx-ask.md`, `AGENTS.md`의 질문 규칙, `docs/INDEX.md`의 자리 안내 | 정책, 기획, 결정, 동작이 적혀 있어도 어느 파일에 있는지는 사람이 알아야 했다 | 문서의 줄을 대며 답하고, 적힌 것이 없으면 없다고 말한다. 설치할 검색 도구가 없다. 뒤에 바뀜: 목차는 `docs/wiki/index.md` |
| wiki-frame (T-139) | 종류마다 폴더가 있는 `docs/wiki/`, 규칙 `docs/wiki/README.md`, 하나뿐인 목차 `docs/wiki/index.md`(`docs/INDEX.md`에서 옮김), 위키 페이지의 문서 검사와 guard, `docs/adr/0030` | 뒤의 작업이 pmaster의 문서와 끝난 기획서를 위키로 옮기려면 자리, 규칙, 먼저 읽게 하는 guard가 있어야 한다 | 자리가 틀리거나 목차에 없는 페이지는 문서 검사가 실패하고, 페이지의 `paths` 아래 코드는 읽을 때까지 기다린다. 이때는 쓴 페이지가 없었다. 뒤에 바뀜: T-137부터 페이지를 옮김 |
| wiki-ingest (T-140) | `/pmx-wiki`, `AGENTS.md`와 `pmx-run`의 줄, `.gitignore`의 pmaster 블록에 `/docs/raw/`, `docs/adr/0031` | 사람이 가진 기획안이나 정책은 AI가 보는 곳에 없었고, 읽지 않고 베껴 넣으면 옛 규칙과 비밀이 딸려 온다 | 새 페이지, 바뀔 페이지, 서로 다른 내용을 먼저 보여 주고, 승인 전에는 아무것도 쓰지 않으며, 새 검토자가 페이지를 원본과 견준다 |
| wiki-in-services (T-141) | pmaster 사용법을 `docs/pmaster/`로 옮김(뭐라고 말하거나 치나를 적은 `README.md`와 설정 문서의 번역을 더함), `/pmx-wiki start`, 업데이트의 옮기기와 알림, `docs/adr/0061` | 서비스의 `docs/`에 pmaster 설명이 섞여 있었고, 연결한 프로젝트에는 사용법이 거의 없었으며, 이미 있는 서비스의 위키는 비어 있었다 | 모든 프로젝트가 사용법을 자기 언어 하나로 받고, 질문은 두 곳을 나눠 찾는다. 첫 페이지는 사람이 목록에서 고른 것만 쓴다 |
| wiki-task-end (T-135) | `scripts/lib/verify/wiki-record.mjs`, `task:` 줄의 작업 종류, `progress.md`의 `wiki:` 줄, `docs/adr/0065` | 문서를 고치라는 지침은 있었지만 빠뜨려도 아무도 몰랐고, 위키가 낡으면 질문에 틀린 답을 한다 | 끝난 기능·버그 작업에 고친 페이지나 이유가 없으면 verify가 실패한다. 종류를 적지 않은 작업은 알리기만 한다 |
| wiki-lint (T-136) | `scripts/lib/wiki-check.mjs`, `/pmx-wiki check`, `check:docs`의 위키 링크 검사, 페이지 끝의 "코드와 견줌" 줄, `docs/adr/0066` | 작업을 끝낼 때만 보면 이미 어긋난 페이지와 아무도 쓰지 않은 주제를 찾지 못한다 | 사람이 부르면 서로 다른 내용, 낡았을 수 있는 페이지, 끊어진 링크, 없는 주제를 보여 주고 고른 것만 고친다. 끊어진 링크는 PR에서 막힌다 |
| after-compaction (T-264) | 압축 뒤 세션 시작 hook의 한 줄(`status.mjs`의 `afterCompaction`), 리더의 첫 글 | 대화가 압축되면 파일로 읽은 스킬이 사라져, 자율 작업의 압축 16번 가운데 10번은 절차를 다시 읽지 않고 커밋까지 갔다 | 압축 뒤 모델이 단계, 다시 부를 pmx-run, 다시 읽을 파일을 받고, 리더는 pmx-run을 Skill 도구로 부르라는 말을 받는다 |
| answer-first-lines (T-261) | 매 입력의 단계 줄과 `pmx-run` 8절의 첫 세 줄, 세션 시작의 실패한 PR 줄, `docs/adr/0069` | 일이 끝났는지, 창을 닫아도 되는지를 사람이 다시 묻는 일이 잦았다 | 마지막 답이 상태, 할 일, 창으로 시작하도록 안내한다. PR을 연 뒤 CI를 기다리지 않고, 검토자 수를 묻지 않는다 |

원본: `docs/project/features.md`(영어. 2026-12-26에 한국어로 옮김)
