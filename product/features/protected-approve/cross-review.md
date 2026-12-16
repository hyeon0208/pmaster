## Review (plan) 2026-12-16 13:52 protected-approve

Reviewers: 3 (size normal, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| AI 설명(description)에 줄바꿈·가짜 guard 줄·ESC·bidi 문자를 넣어 창 글을 흉내 냄 (bugs-1, fresh-2) | 받아들임, 계획 고침 | 설명은 한 줄로 합치고 제어·bidi 문자를 빼고 길이를 제한해 따옴표 안, 맨 끝에 둔다. 경로도 이스케이프. `ask-exact`에 단계 추가 |
| 이름 바꾸기에서 옛 경로가 numstat에 안 나옴, 실행 비트만 바뀌면 +0 −0 (bugs-1, fresh-2, fresh-2는 시험으로 확인) | 받아들임, 계획 고침 | `--summary`의 rename·copy·delete·mode 줄에서 양쪽 경로를 뽑아 보호 판정·⚠·창에 쓴다. `ask-warnings`에 guard를 옮겨 없애는 패치, 실행 비트 변경 추가 |
| sha256을 어느 글자에 매기는지 (bugs-1) | 받아들임 | 끝 표시 앞 줄바꿈까지 포함한 몸(bash가 git에 넘기는 그 글자)으로 정한다 |
| `apply.whitespace` 같은 git 설정이 적용 글자를 바꿈 (bugs-1) | 받아들임 | guard 검사에 `-c apply.whitespace=nowarn` 고정, 저장소에 `apply.*` 설정이 있으면 막는다. `same-bytes`에 설정을 켠 경우 추가 |
| `no-human-no-ask`의 PMX_AUTO_RUN 기대값이 모호/서로 다름 (bugs-1, goal-3) | 받아들임 | 설명을 단계에 맞춰 "ask 아님, 기존 자율 작업 규칙 그대로(리더 아닌 경우 exit 2)"로 고친다 |
| 보호 경로 없는 같은 모양 패치는 지금도 "pipe"로 exit 2 (bugs-1, fresh-2) | 받아들임 | 기대값을 "exit 2(기존 규칙)"로 적는다 |
| `.git/HEAD`처럼 보호 목록에 없는 `.git/` 경로는 `.git/` 검사에 닿지 않음 (goal-3) | 받아들임 | `.git/` 검사를 보호 경로 판정 앞에 둔다(git도 invalid path로 거절함을 fresh-2가 확인) |
| 패치 몸의 제어·bidi 문자, CRLF·끝 공백 끝 표시 (fresh-2) | 받아들임 | `\t`·`\n` 밖의 제어 문자, bidi 문자, `\r`가 있으면 막는다. 정규식에 `m` 플래그 없음. `bad-patch`·`strict-shape`에 추가 |
| 긴 패치는 창에서 잘림 (fresh-2) | 사람에게 물음 | 방식 선택(아래 대안 A)에 달림. 1안이면 줄 수 상한 |
| ⚠ 목록이 좁음 (fresh-2) | 받아들임 | `scripts/lib/verify/`, `scripts/lib/audit/`, `land.mjs`, `stop-hook.mjs`, `.githooks/`, `.github/`, CODEOWNERS 추가 |
| 사람만 판단할 기준이 acceptance에 없음 (bugs-1, goal-3) | 받아들임 | 성공 기준 1은 TASKS.md 사람 확인 작업으로 판정한다고 intent·acceptance 설명에 적는다 |
| 성공 기준 5(`! git apply` 길, 기존 테스트) 항목 없음 (goal-3) | 받아들임 | `strict-shape`에 "파일 인자 `git apply f.patch`는 main과 같은 판정" 단계. 테스트 수는 verify의 비교가 맡음 |
| `forgery-no-effect`의 red 이유가 대조뿐 (goal-3) | 받아들임 | progress에 적고, 형태 목록 수 ≥ 20 단언 |
| 테스트 이름은 id로 시작 (goal-3) | 받아들임 | 계획 5절에 적음 |
| auto 모드는 hook 출력까지만 자동 시험 (goal-3) | 받아들임 | `ask-exact` 설명에 적음 |
| 바뀐 결정 ②(매번 묻기) ③(/pmx-apply 없음)을 사용자가 따로 답하지 않음 (goal-3) | 사람에게 물음 | 사용자가 바뀌는 결정은 따로 묻도록 요청함 |
| 창에 이유 글이 실제로 보이는지, allow 규칙·"다시 묻지 않기"가 ask를 건너뛰는지 먼저 시험 (goal-3, bugs-1) | 사람에게 물음 | 설계 핵심이 기대는 사실이라 테스트 전에 사람 시험을 권함 |
| 창 문구 언어 (bugs-1) | 사람에게 물음 | 기준에 문구가 박히므로 지금 정해야 함 |
| 승인 피로: 약화를 작은 패치로 나눠 승인받기 (fresh-2) | 받아들임(문서만) | 남는 구멍으로 topic 문서에 적는다 |
| "AI가 보호 경로를 바꾸는 공식 통로"는 되돌리기 어려움 (bugs-1) | 받아들임 | hard-decisions에 한 줄, ADR 0007로 남김 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| (2) 보호 경로 Edit/Write 도구 호출에 guard가 `ask`, Claude Code가 정확한 diff를 창에 보임 (fresh-2) | 사람에게 물음(추천) | heredoc 파싱·잘림·제어 문자·git 설정·이름 바꾸기 문제가 사라지고 코드가 작다. 대신 파일마다 창이 뜨고 "창 한 번" 결정이 바뀜 |
| (3) 새로 만들지 않고 막을 때 요약과 `! git apply` 한 줄만 보임 (fresh-2) | 유지하지 않음 | 처음 요청(복사·붙여 넣기 없애기)을 못 이룸 |

## Review (code) 2026-12-16 17:55 protected-approve

Reviewers: 3 (size normal, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 모드만으로 사람이 있다고 봄, SDK·-p·permission-prompt-tool (fresh-2, bugs-1) | accepted | attended() 조건 추가, no-human-no-ask에 화면 없는 세션 3가지 |
| auto 모드에서 분류기가 답할 수 있음 (fresh-2, bugs-1) | accepted(문서) | 코드로 확인 불가, ADR·topic·T-023 ⑥에 적음 |
| mod가 창을 건너뜀 (bugs-1) | accepted(문서) | intent 범위 밖에 이미 있음, T-023 ⑦ |
| ⚠ 목록에 검사 장치 빠짐 (bugs-1, fresh-2) | accepted | git-config·auto/·docs-guard·plan-gate·prove-check·mistakes·check-*·eslint·agents 추가, 테스트 |
| 대소문자 다른 경로가 창에 그대로 (fresh-2) | accepted | realpathSync.native로 비교해 막음, 테스트 |
| 자율 기록 폴더 검사가 실제로 안 됨 (goal-3) | accepted | 프로젝트 안 보호 경로의 PMX_AUTO_HOME으로 대조·차단 단언 |
| docsLanguage 미검사, 새 파일 표시, 쉬운 말 요약 안내 (goal-3) | accepted | 단언 추가 |
| prove-check 단언 약화 (goal-3) | rejected | ownTmp는 TMPDIR로 prove-check가 실제로 쓰는 곳이고, 재현 테스트가 공용 tmpdir 간섭을 따로 검사 |
| paths.length !== 1 느슨함 (bugs-1) | rejected | Edit·Write 입력의 경로 필드는 file_path 하나, guard가 모든 경로를 모아 하나일 때만 ask |
| T-021이 같은 브랜치 (goal-3, bugs-1) | rejected | pmx-run 7절 방식(별도 버그 작업, 같은 브랜치, 커밋 분리), PR 설명에 밝힘 |
| 구현 미커밋 (bugs-1) | rejected | autoCommit false, 사람 승인 뒤 커밋 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 보호 경로 표 하나로 합치기 | next task | T-024, 이번 범위 밖 구조 변경 |
| settings의 permissions.ask 규칙 사용 | keep | 허용 규칙과의 우선순위·bypass 동작이 불확실, hook ask가 이유 글을 함께 냄 |

