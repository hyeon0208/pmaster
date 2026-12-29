# 끝난 기능의 기획서를 위키로(wiki-finished-plans) intent

- 상태: 자율 작업이 정함 (2026-12-30, 사람 검토 없음)
- 계기: TASKS.md T-143. 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "guard는 명령을 어떻게 읽나", "왜 이렇게 했나"를 위키에서 찾는다. 지금은 끝난 기능 150여 개의 기획서에 흩어져 있고, 위키에는 guard를 설명하는 페이지가 없다. 이 작업은 끝난 기획서를 주제 11개로 나누고, 첫 주제(명령 막기와 보호 파일, 기능 10개)를 옮긴 뒤 원본을 지운다.
- 성공 기준: `acceptance.json` 4개. 원본의 결정·규칙·남은 문제가 빠지지 않았음을 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표:

  | 항목 | 결정 | 근거 |
  |---|---|---|
  | 나누기 | 주제 11개, 작업과 PR도 저마다. 기능 하나는 한 주제에만 | 승인된 기획("주제별로 작업을 나누고 PR도 따로"). 한 번에 대조할 원본(기획서, 질문, 검토 기록)이 150KB쯤을 넘지 않아야 빠뜨리지 않음. 의견 셋 일치 |
  | 첫 주제 | 명령 막기와 보호 파일 | 위키에 guard 페이지가 하나도 없음 |
  | 옮기는 것 | 지금 동작(코드와 견줌), 규칙, 고른 것과 버린 것과 이유, 정한 쪽, 배운 점, 남은 한계 | 옛 문장을 그대로 옮기면 지금과 다른 말이 섞임. 의견 셋 일치 |
  | 옮기지 않는 것 | 이미 고친 지적, 그때의 파일 목록과 순서, 결정 기록이나 남는 파일에 이미 있는 것. 이유를 `moved.md`에 적음 | 같음 |
  | 고치지 않은 빈틈 | 무엇을 막지 못하는지만 종류로 적고 넘어가는 꼴은 뺌 | 위키 규칙과 승인된 기획. 의견 셋 일치 |
  | 이번 실행에서 더할 주제 | 2개(완료 판정, 검토). 이 작업에서 옮기지 않고 저마다 다른 작업과 PR로 함. 이 작업의 틀이 정해진 뒤 더함 | 한 실행에 더할 수 있는 작업은 3개. 하나는 꼭 필요한 고침을 위해 남김(위험 의견) |
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

이 작업이 만들거나 고치는 페이지:

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `architecture/guard-commands.md` (새로) | guard가 막는 겹에서 하는 일, 명령을 세 번 읽는 법, 묶음과 주석, 다른 명령을 실행하는 도구, 시간, 막지 못하는 것 | `scripts/lib/guard.mjs` |
| `architecture/guard-deploys-and-patches.md` (새로) | 배포와 게시, 옵션을 두 가지로 읽기, 패치가 쓰는 파일과 폴더 | `scripts/lib/guard.mjs` |
| `architecture/script-entry-points.md` (새로) | 스크립트가 "명령으로 불렸나"를 판정하는 법과 그것을 지키는 테스트 | 없음 |
| `architecture/protected-approval.md` | 빠진 것만 더함 | 그대로 |
| `decisions/guard.md` (새로) | 위 주제에서 고른 것, 버린 것, 이유, 정한 쪽, 결정 기록 | 없음 |
| `lessons/guard.md` (새로) | 겪은 문제, 재는 법에서 배운 것 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`의 표에 적는다. 줄 범위로 적고, 파일마다 첫 줄부터 끝까지 빈틈이 없어야 한다. 원본은 커밋 976190bd의 것이다. 테스트가 읽으므로 남긴다.
- 지우는 것: 기능 10개의 `intent.md`, `questions.md`, `questions-review.md`, `cross-review.md`(모두 27개). 남기는 것: `acceptance.json`, `progress.md`.
- 순서: 페이지와 `moved.md`를 쓰고, 만들지 않은 검토자가 대조하고, 그 결과(검토자, 원본의 커밋과 파일 수, 찾은 것과 고친 것, 남은 빠진 것 0, 고치지 않은 빈틈의 꼴이 새로 적힌 것 0)를 `progress.md`에 적은 커밋을 만든 다음, 지우는 커밋을 따로 만든다.
- 지우기 전에 확인한 것(2026-12-30): 이 10개 가운데 끝나지 않은 작업이 `feature:`로 가리키는 것과 "확인: 아직"이 남은 것은 없다. T-023(허락 창을 실제 세션에서 확인)은 결과에 따라 설계로 돌아가므로, 버린 방법과 이유를 `decisions/guard.md`에 옮기고 T-023의 줄에 두 페이지를 적는다.
- 남기는 `progress.md`가 "결과는 intent의 표"라고 가리키는 수는 `lessons/guard.md`와 결정 기록에 있어야 한다.
- 원본을 가리키던 지금 읽는 문서의 경로를 새 페이지로 고친다: `docs/adr/0062`의 마지막 줄 하나.

### 나눈 표

이 표의 150개와 아래에서 빼 둔 3개가 `product/features/`의 기능 모두다(이 작업들 자신은 빼고). 한 기능은 한 줄에만 있다.

| 차례 | 작업 | 주제 | 원본 | 기능 |
|---|---|---|---|---|
| 1 | T-143 | 명령 막기(guard)와 보호 파일 | 129KB | `guard-behind-tools`, `guard-comment-quotes`, `guard-grouped-commands`, `guard-missed-commands`, `guard-package-runners`, `entry-through-link`, `patch-through-link`, `protected-approve`, `protected-table`, `three-security-findings` |
| 2 | T-243 | 완료 판정과 테스트 세기 | 124KB | `count-in-strings`, `tests-in-strings`, `exact-base-ref`, `exact-test-names`, `failure-signature`, `no-output-failure`, `one-base-rule`, `verify-needs-base`, `verify-origin-base`, `verify-hung-check`, `verify-parallel`, `verify-temp-cleanup`, `task-number-twice`, `stop-hook-slow-verify`, `gitleaks-error-reason`, `prove-check-flaky`, `long-prompt` |
| 3 | T-244 | 검토와 검토자 | 148KB | `review-unify`, `review-unify-fixes`, `review-unify-rest`, `subscription-reviewers`, `codex-answer-form`, `security-seat`, `one-reviewer-default`, `one-answer-rule`, `review-answer-kept`, `blocked-reviewer`, `local-review-real`, `one-line-dispute`, `closed-stays-closed`, `keep-findings`, `restored-finding-text`, `stop-cuts-reviewers` |
| 4 | T-245 | 검사의 복사본, 의존성, 시간, CI | 151KB | `cut-with-children`, `deps-limit`, `prove-deps-limit`, `prove-install-failed`, `half-copied-deps`, `read-only-copy`, `red-copy-limit`, `red-nested-packages`, `codex-beside-gitleaks`, `suite-time-limit`, `test-gaps`, `test-temp-cleanup`, `long-test-files`, `ci-by-time`, `ci-in-parts`, `ci-judges`, `ci-speed`, `land-finished-message`, `land-in-progress-message`, `revert-in-ci`, `main-ci-busy`, `running-ci-logs` |
| 5 | T-246 | 자율 작업의 시작, 맡기기, 보고 | 151KB | `auto-handover`, `auto-handover-work`, `handover-by-number`, `leave-decisions`, `leftover-tasks`, `leftover-tasks-red-tests`, `auto-language`, `auto-author-marker`, `auto-finish-notice`, `auto-fast`, `auto-without-protection`, `public-report-words`, `report-gaps`, `failed-checks-report`, `start-binding`, `next-start-same-moment`, `leader-gaps` |
| 6 | T-247 | 자율 작업의 판정, 머지, 재개 | 146KB | `auto-blocked-hold`, `auto-criteria-first`, `auto-criteria-guard`, `auto-guard`, `auto-env-tests`, `auto-merged-early`, `final-check-red-tests`, `final-check-resumed`, `fix-without-ci`, `frozen-check-logs`, `frozen-package-json`, `frozen-settings-writable`, `resume-criteria`, `resume-record` |
| 7 | T-248 | 자율 작업의 git, 세션, 함께 만들기 | 115KB | `git-change-noticed`, `git-replace`, `shared-git-restore`, `shared-git-state`, `leader-no-git-login`, `split-work`, `split-work-run`, `tasks-md-conflict`, `session-leftovers`, `cut-off-wait`, `fetch-advice-in-session` |
| 8 | T-249 | 디자인, 기획, 전문 지침 | 112KB | `design-canvas`, `design-canvas-words`, `design-gate`, `no-design-question`, `expert-guides`, `fitted-guides`, `ai-docs-english`, `stack-neutral-guidance`, `writing-templates`, `weaker-notes` |
| 9 | T-250 | 새 프로젝트와 연결, 앱, 스택, GitHub | 145KB | `adopt-followup`, `adopt-root-package`, `app-folders`, `app-folders-connect`, `app-folders-list`, `app-folders-new`, `connect-missed-apps`, `nextjs-adopt`, `nextjs-handoff`, `actions-through-service`, `stack-structure`, `setup-wizard`, `init-identity`, `github-setup`, `ai-level`, `release-v2-1-0` |
| 10 | T-251 | 업데이트, 기록 정리, 작업 목록과 이어 하기 | 87KB | `pmx-update`, `pmx-update-followups`, `installed-json-alarm`, `records-cleanup`, `records-cleanup-fixes`, `resume-and-list`, `stage-records`, `status-language` |
| 11 | T-252 | 서비스 위키 자신(마지막) | 115KB | `wiki-autonomous-work`, `wiki-frame`, `wiki-in-services`, `wiki-ingest`, `wiki-lint`, `wiki-task-end`, `wiki-topics`, `wiki-update-checks`, `service-wiki` |

- 빼 둔 것: `fullstack`과 `readable-code`는 T-108이, `scripts-folders`는 T-107이 끝날 때까지 남긴다(승인된 기획). 끝나면 T-252가 옮긴다.
- `service-wiki`와 이 작업들의 기획서는 나머지가 모두 끝날 때까지 쓰므로 마지막(T-252)에 옮긴다.
- 끝나지 않은 작업이 `acceptance.json`을 고치려고 이름을 댄 기능(`adopt-root-package`, `resume-criteria`, `resume-record`)은 그 파일을 남기므로 기획서는 옮길 수 있다.
- 지우는 기획서는 `intent.md`, `questions*.md`, `cross-review.md`, `plan.md`, `options.md`다(승인된 기획). 그 밖의 파일(`rule-map.md`, `mockup.html`, `demo.mjs`, `drafts/`, `comparison/`)은 그 주제의 작업이 하나씩 정한다. 테스트가 읽는 파일은 남긴다: `stack-neutral-guidance/rule-map.md`, `stack-structure/intent.md`(테스트를 새 페이지로 고치면 지울 수 있음), `moved.md`.

### 나머지 작업이 따를 방법

1. 원본, 그 주제의 위키 페이지와 결정 기록, 지금 코드를 읽는다. 끝나지 않은 작업(`TASKS.md`)이 `feature:`로 가리키거나 "확인: 아직"이 남은 기능은 지우지 않는다.
2. 주제의 페이지에 지금 모습을 쓰고, 결정은 `decisions/`, 배운 점은 `lessons/`의 주제 페이지에 쓴다. 있는 페이지가 있으면 거기에 더한다.
3. 자기 기능 폴더에 `moved.md`를 쓴다. 이유에 "낡음"만 적지 않는다. "이미 있음"에는 파일을, "이미 고침"에는 코드나 테스트를 댄다. 결정, 규칙, 남은 문제는 "낡음"만으로 빼지 않는다.
4. 만들지 않은 검토자가 원본과 페이지를 대조하고, 빠진 것과 새로 적힌 빈틈의 꼴이 0이 되면 `progress.md`에 적는다.
5. 대조한 기록을 커밋한 뒤, 지우는 커밋을 따로 만든다.
6. `scripts/test/wiki-finished-plans.test.mjs`의 `PIECES`에 자기 줄을 더한다. 완료 기준은 이 작업의 것과 같은 모양이다.

## 왜
- 지금 모습을 알려면 옛 기획서 여러 개와 코드를 함께 읽어야 한다. guard는 기능 다섯이 이어서 고쳤고, 앞의 기획서가 "막지 못한다"고 적은 것을 뒤의 것이 고쳤다.
- 끝난 기획서를 남겨 두면 검색할 때 옛 동작이 지금 것처럼 나온다.

## 범위 밖
- 나머지 주제 10개(위 표의 T-243~T-252)
- guard의 동작을 바꾸기. 빈틈은 이미 있는 작업(T-121, T-233)과 결정 기록에 있다.
- 결정 기록(`docs/adr/`)에 적힌 예 지우기. 승인된 기록의 내용은 고치지 않고(지운 파일을 가리키는 경로만 바꿈), git 기록에도 남는다.
- 끝난 작업의 줄과 `progress.md`에 적힌 옛 경로. 그때의 기록이라 그대로 둔다.

## 용어
없음

## 결정
- 지금 동작은 원본이 아니라 코드를 보고 적는다. 원본과 코드가 다르면 코드가 맞고, 다른 것을 `moved.md`에 적는다.
- "정한 쪽"은 사람(hyeonjun)과 AI(자율 작업, 사람 검토 없음)를 나눠 적는다.
- `three-security-findings`의 기획서에는 옮길 내용이 없다(공개 저장소라 적지 않았음). 이유만 적고 지운다.
- `add-task`로 더하는 작업의 제목은 `TASKS.md`의 번호로 시작한다. 리더가 그 줄을 이어 쓰게 하기 위해서다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- guard의 페이지를 둘로 나눔 (추정): 한 쪽에 모두 적으면 100줄을 훨씬 넘음. `guard.mjs` 하나가 두 쪽을 모두 읽게 하지만 합쳐도 짧음
- 테스트 파일 하나에 주제마다 줄을 더함 (추정): 주제마다 같은 검사라 파일을 따로 두면 같은 코드가 11번 생김

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
