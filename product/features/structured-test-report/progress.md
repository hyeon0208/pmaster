# structured-test-report 진행 기록

T-044: 테스트 실패를 기계용 출력으로 읽기.

- 2026-12-22 task: T-044
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 측정: node 26.15.0에서 `NODE_OPTIONS`로 `--test-reporter`를 주면 명령에 자기 `--test-reporter`가 있을 때 "must match the number of specified '--test-reporter-destination'"로 바로 실패하고, 출력 대상 없이 자체 reporter 하나만 주면 사람이 읽는 출력이 사라짐. spec(stdout)과 자체 reporter(stderr, 아무것도 쓰지 않고 파일에 직접 씀)를 함께 주면 출력은 그대로이고 실패 기록이 남음. 테스트 파일 안에서 띄운 중첩 `node --test --test-reporter=spec`은 같은 NODE_OPTIONS를 물려받아 깨지므로, `--import` 모듈이 테스트 자식(NODE_TEST_CONTEXT)과 `--test-isolation=none` 실행기에서 NODE_OPTIONS를 원래 값으로 되돌림 — 중첩 실행 정상, 중첩 실패는 기록되지 않음을 확인
- 2026-12-22 측정: node 26의 test:fail 이벤트에 testId·parentId가 있어 묶음 경로를 만들 수 있음. 파일 단위 실패(로드 실패, process.exitCode, 테스트 뒤 비동기 오류)는 이름이 파일 경로이고 error에 exitCode가 있음. 비동기 오류의 원인은 그 파일의 test:diagnostic("… generated asynchronous activity after the test ended. This activity created the error "Error: late boom" …"), 로드 실패의 원인은 그 파일의 test:stderr에만 있음
- 2026-12-22 측정: NODE_OPTIONS에 `--test-reporter=<자체> --test-reporter-destination=stderr --test-reporter-destination=stdout`를 주고 명령이 `--test-reporter=tap`(출력 대상 없음)을 지정하면 tap이 stdout과 짝지어 TAP 출력이 그대로이고 보고도 남음. testId는 실행기의 파일 단위 테스트와 자식의 테스트가 같은 번호를 써서, 끝에 모아 경로를 만들면 묶음 이름이 파일 이름으로 바뀜 — 실패 이벤트가 올 때 경로를 만듦. `--import` 모듈은 npm 프로세스(NODE_TEST_CONTEXT 없음, `--test` 없음)에서 아무것도 바꾸지 않음
- 2026-12-22 review: plan 1 reviewers, 9 findings (6 fixed, 3 decided)
- 2026-12-22 decision: 기계용 보고는 NODE_OPTIONS로 붙이는 node reporter로 받음(명령 글은 그대로) — 작업 글이 두 번째 --test-reporter를 정했고 spec 요약 읽기는 글 짐작이 남음. 시작 오류일 때만 붙이지 않고 다시 돌림, 보고는 서명에만 씀. decide 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 검사받는 코드가 보고 파일을 꾸밀 수 있는 위협은 받아들이고 ADR에 적음 — 출력 꾸미기와 같은 수준이고 얻는 것은 STOP을 미루는 것뿐, 판정은 종료 코드. 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 이번 범위는 node만, vitest·Gradle은 TASKS.md에 바로 다음 작업으로 — 범위를 작게 해 끝까지 확인, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 서명 모양이 바뀌어 첫 실행에서 연속 횟수·실수 묶음이 한 번 끊기는 것은 받아들임, ADR 0004에 적음 — T-029·T-041과 같음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 작업 종류를 기능으로, TASKS.md 커밋을 `refactor:`에서 `feat: failure signatures from a structured test report`로 바꿈 — 리팩터링은 새 기준을 둘 수 없는데 서명 글·비동기 원인·출력 삼키는 명령 처리가 바뀜, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-22 decision: 기준 4의 4단계를 커밋 전에 고침 — 안쪽 스크립트의 reporter가 출력 대상까지 지정하면 개수가 맞아 부딪히지 않으므로, 다시 돌리는 길을 실제로 확인하게 출력 대상 없는 reporter로 (by 자율 작업)
- 2026-12-22 red: 593cf3e `test: structured-test-report acceptance criteria` — 네 항목 모두 실패(서명이 통과 테스트가 찍은 `✖ fake (Nms)`, 비동기 오류는 `✖ a.test.mjs (Nms)`만, 삼킨 출력은 silent, 보고 없음)
- 2026-12-22 fix: 새 `node-test-report.mjs`(실패를 JSON 줄로 덧붙임, 묶음 경로는 실패 순간에, stderr 파일 이름은 실제 경로로 맞춤), `node-test-env.mjs`(테스트 자식에서 NODE_OPTIONS 되돌리기), `run.mjs`(testReportOptions·readTestReport, 시도마다 보고 파일, node가 거부하면 붙이지 않고 다시), `signature.mjs`(failureOf가 보고를 먼저), `main.mjs`(행에 testFailures, result.json에서는 뺌). 처음 구현에서 로드 실패의 원인이 비었음: test:stderr는 파일을 실행기에 준 상대 경로로, test:fail은 실제 경로로 부름 — 둘 다 실제 경로로 맞춤. 문서: ADR 0017, ADR 0004 덧붙임, configuration.md, how-it-works 3개, CHANGELOG, TASKS.md T-058(vitest·Gradle)
- 2026-12-22 verify: `scripts/verify` → VERIFIED (4 checks, 181 acceptance items, red 4개 통과, tests 751 -> 755, 증거 .pmaster/evidence/structured-test-report/20261222-013419-946-c5ad, 보고 파일 182개 — 모두 통과라 비어 있음) (human interventions: 0, none)
- 2026-12-22 fix: `npm run -s <스크립트>`의 `-s`를 스크립트 이름으로 읽던 것을 고치고 붙이는 조건 테스트 하나를 더함
- 2026-12-22 fix: 검토 전 스스로 다시 봄 — ① 기준 report-swallowed-output의 테스트가 기준 명령(`grep -qE "^ok"`) 대신 `"^ok never"`를 쓰고 있었음: 실패 테스트만 든 파일로 기준 명령 그대로 돌리게 고침(구현 전 코드에서 실패함을 593cf3e의 scripts로 확인) ② 출력을 삼켜 보고로만 서명된 행은 verify 보고에 아무 줄도 없었음: `node test report: <증상>` 줄을 적음 ③ reporter 모듈이 없을 때(scripts 일부만 복사)의 시작 오류도 붙이지 않고 다시 돌림
- 2026-12-22 측정: `node --test --test-isolation=none`(실행기 안에서 테스트)도 runWithRetry가 보고에서 실패를 읽음
- 2026-12-22 decision: 붙이지 않고 다시 돌리는 조건은 "node 시작 오류 + 보고가 빔"(decide 의견의 "테스트가 하나도 돌지 않음"이 아님) — 기준 4의 4단계처럼 앞선 `node --test`가 통과한 뒤 안쪽 스크립트에서 부딪히면 테스트는 돌았지만 보고에 실패가 없음. 실패가 기록된 시도는 다시 돌리지 않으므로 상태를 쓰는 테스트가 실패 뒤 두 번 도는 일은 없음 (by 자율 작업)
- 2026-12-22 decision: 테스트 안에서 돌리는 verify는 NODE_TEST_CONTEXT를 물려받아 글 짐작 길을 타는 것을 그대로 둠, ADR 0017에 적음 — 되돌리기 조건을 좁히면 main의 승인된 기준 node-stop-by-test가 깨짐 (by 자율 작업)
- 2026-12-22 decision: ADR 0017과 TASKS.md T-057에 "grep -q 꼴도 테스트가 실패하면 보고로 서명, 출력 없는 실패는 건너뜀·테스트 없음일 때뿐"을 적음 (by 자율 작업)
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-22 self-correct: nothing due
- 2026-12-22 확인 못 함: node 20·22·24에서의 동작(NODE_OPTIONS의 `--import`·`--test-reporter` 허용, testId·parentId) — 이 컴퓨터에는 node 26.15.0만 있음. 거부되면 붙이지 않고 다시 도는 길로 감
- 2026-12-22 verify: 1a72770에서 `scripts/verify` → VERIFIED (4 checks, 181 acceptance items, red 4개 통과, tests 751 -> 756, 증거 .pmaster/evidence/_run/20261222-015244-718-48b4), `scripts/audit-run . --base origin/main` → PASS (human interventions: 0, none)
- 2026-12-22 검토 1회차(bugs-1) 7건: r1-1(치명) node 22 이하는 비대화형 기본 reporter가 tap인데(공식 문서 v22 test.html, Context7로 확인) verify가 spec을 대신 세워 TAP을 grep하는 명령의 결과가 바뀜 — 명령 폴더에서 `node -p process.versions.node`로 버전을 물어(폴더·PATH마다 한 번) 23 이상에서만 붙이고, 22 이하·모르면 아무것도 붙이지 않게 고침. 버전을 22라고 답하는 가짜 node로 NODE_OPTIONS가 그대로인 것을 테스트. r1-2 ADR 0017·intent·CHANGELOG·how-it-works의 버전 설명을 고침. r1-3 보고의 이름·오류에 든 줄바꿈·제어 문자를 한 칸으로(progress.md에 기록 모양의 줄이 생기지 않게), 테스트 추가. r1-4 실패 뒤 재시도가 시간 초과면 첫 시도의 보고로 서명하는 회귀 테스트 추가(`report(last)`로 바꾸면 실패함을 확인). r1-5 실패 없는 보고 파일은 지우고, 안쪽에서 늦게 부딪히면 명령 전체가 다시 도는 비용을 ADR에 적음(테스트가 시작하지 않았을 때만 다시 돌리면 승인된 기준 4의 4단계가 깨짐). r1-6 범위를 TASKS.md T-058에 적음. r1-7 대안 (a)(node 버전을 물어 맞춤)을 받아들였고, 테스트 자식의 process.execArgv에 `--import`가 남는다는 점을 ADR에 바로잡음
- 2026-12-22 확인 못 함: 실제 node 22 바이너리로 돌려 보기 — 내려받기를 이 세션의 훅이 막음(샌드박스로 돌림). 버전 판정은 가짜 node로만 확인
- 2026-12-22 verify: 8a45977에서 `scripts/verify --feature structured-test-report` → VERIFIED (4 checks, 181 acceptance items, red 4개 통과, tests 751 -> 760, 증거 .pmaster/evidence/structured-test-report/20261222-024748-031-3361), `scripts/audit-run . --base origin/main` → PASS (human interventions: 0, none)
