# records-cleanup-fixes 진행 기록

T-013: records-cleanup(T-007) 검토에서 남은 지적 ① 대화 기록을 꾸며 Read를 흉내 냄 ② 같은 실패 횟수가 증거 보관 개수에 기댐 ③ 큰 대화 기록을 hook마다 통째로 읽음 ④ 횟수 기록을 `.pmaster/state/runs/`로 옮기는 다른 설계.

- 2026-12-17 task: T-013
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람의 말 "검토 1")
- 2026-12-17 재현: ① guard가 `echo … >> ~/.claude/projects/<프로젝트>/<세션>.jsonl`·`rm <대화 기록>`을 통과시킴 ② 같은 실패 2번 뒤 첫 실행 폴더를 지우면 세 번째 실패에서 STOP이 나오지 않음 ③ 이 컴퓨터의 420MB 대화 기록에서 문서 guard 한 번에 1.1초·메모리 1.8GB, Node 힙 32MB에서 64MB 대화 기록이면 hook이 메모리 초과로 죽어 Edit가 막히지 않음
- 2026-12-17 decision: ① guard가 Claude Code `projects` 폴더에서 `memory/` 밖으로의 쓰기·복사·옮기기·지우기를 막고 읽기는 엶 — `>>`·`cp`·`rm`이 가장 쉬운 길이고 대화 기록은 되살릴 수 없음, `memory/`는 에이전트가 정상적으로 씀. 스크립트 쓰기는 못 막는 한계를 ADR 0003에 적음. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ② result.json에 `streak`을 적고 횟수는 max(남은 실행을 거슬러 센 값, 직전 실행 streak + 1) — 지운 실행이 있어도 줄지 않고, 직전 result.json을 낮춰도 거슬러 센 값 아래로 안 내려감(위험 관점 조건), 동시 실행 기준(concurrent-verify)도 그대로. 보관 개수는 승인된 기준 문구라 그대로. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ③ 4MB 조각으로 흘려 읽고 관련 낱말이 없는 줄 묶음은 건너뜀, 캐시 없음 — 상태 파일을 다시 만들지 않음(ADR 0003 취지), 판단은 같음. 조각 경계에 걸친 줄을 테스트로 둠(기술·위험 조건). 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ④ 이번에는 하지 않고 TASKS.md에 사람 확인 항목으로 남김 — 사람이 2026-12-16(T-012)에 받아들인 되돌리기 어려운 근거(증거에서 셈, ADR 0004)를 자율 작업이 하루 만에 다시 바꾸지 않음, ②로 보관 개수 연결은 풀림. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ⑤ ADR 0003·0004 Status를 사람 확인(2026-12-16, T-012, records-cleanup intent 변경 이력)에 맞춰 accepted로 고침 — intent에 날짜와 함께 확인 기록이 있음. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-17 red: 76e389e `test: records-cleanup-fixes acceptance criteria` — 세 항목 모두 실패(guard가 `echo >>` 대화 기록 통과, 첫 실행 폴더를 지운 뒤 STOP 없음, 힙 32MB에서 hook이 메모리 초과로 죽음). 조각 경계 테스트는 옛 코드(통째로 읽음)에서도 통과하는 것이 맞음
- 2026-12-17 fix: ① `scripts/lib/guard.mjs` `claudeProjects`·`inTranscripts`를 `isProtected`·`holdsProtected`에, `contextFor`가 `transcript_path`를 넘김 ② `scripts/lib/verify/evidence.mjs` `streakOf`, `main.mjs`가 첫 result.json 쓰기 전에 `result.streak`을 적고 횟수는 그 값 ③ `scripts/lib/docs-guard.mjs` 마지막 `compact_boundary`를 뒤에서 찾아 그 뒤부터 4MB 조각으로 읽음(관련 낱말이 없는 조각은 건너뜀)
- 2026-12-17 확인: 옛 코드와 새 코드의 `knownDocs` 결과(문서별 아는 줄, drift)를 이 컴퓨터의 큰 대화 기록 5개(400MB·151MB·125MB·119MB·이 세션)에서 비교 — 모두 같음. 시간: 요약된 대화 기록 151MB 696→21ms, 125MB 371→44ms, 119MB 476→35ms. 한 번도 요약되지 않은 400MB(같은 문서를 자주 읽음)는 1.5→1.2초라 위험·기술 의견의 조건(0.5초 초과면 캐시를 사람에게 제안)대로 TASKS.md T-031로 올림
- 2026-12-17 확인: 뒤에서 찾는 조각의 겹침을 빼도 조각 경계 테스트가 통과함 — 뒤에서 찾기는 시작 위치만 정하고 앞으로 읽는 루프가 지나는 경계마다 다시 초기화하므로, 놓쳐도 느려질 뿐 판단은 같음(설계상 맞음)
- 2026-12-17 docs: ADR 0003·0004 Status를 accepted(사람 확인 2026-12-16)로, 0003 결과에 조각 읽기와 대화 기록 보호·한계, 0004 결과에 `streak`. `docs/documents*.md` 증거 줄에 `streak`, AGENTS.md 문서 guard 줄에 대화 기록 보호. TASKS.md T-025에 ④ 다른 설계를 사람 확인 조건으로 붙임
- 2026-12-17 verify: `scripts/verify` → VERIFIED (base origin/main, 4 checks, 77 acceptance items, red 3개 통과, tests 593 -> 597, 증거 .pmaster/evidence/records-cleanup-fixes/20261216-212907-034-2a2b) (human interventions: 0, none)
- 2026-12-17 review: pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-17 독립 검토(advisor) 반영: ① 하드 링크 구멍(`ln <대화 기록> /tmp/x` 뒤 `/tmp/x`에 쓰기)을 `holdsProtected`가 대화 기록 자체도 보호로 보게 막음, 하드 링크·`cp -l`·심볼릭 링크를 거친 쓰기 단언을 transcript-guarded 테스트에 더함 ② T-013 줄에 이번 범위, plan.md ③에 뒤에서 마지막 경계 찾기·4단계 문서 범위, ADR 0003·0004의 새 결과 줄에 "자율 작업이 정함, 사람 검토 전", 자율 작업 주제 문서의 리더에게도 막히는 목록에 대화 기록 (by 자율 작업)
- 2026-12-17 decision: ③ 앞으로 조각 읽기에 더해, 그 에이전트의 마지막 `compact_boundary`를 뒤에서 찾아 그 뒤부터 읽음 — 앞의 기록은 어차피 초기화되므로 판단이 같고, 요약된 큰 대화 기록에서 0.4~0.7초가 20~45ms로 줄어듦. 상태 파일 없음(Q3 A 범위 안) (by 자율 작업)
- 2026-12-17 확인: ② 기술·위험 의견의 조건 "이어 센 값 = 거슬러 센 값": 무작위 실행 순서(판정·서명·통과 수·브랜치·merge-base를 섞은 25번 × 3000묶음)에서 `streakOf`가 `sameFailureCounts`와 75,000번 모두 같음. 앞선 실행을 모두 지우고 직전 하나만 남겨도 75,000번 모두 같음
- 2026-12-17 확인: 이 컴퓨터의 `~/.claude/projects/<프로젝트>/` 안에는 `<세션>.jsonl`(5076), `<세션>/` 폴더(515), `memory/`(82)만 있음 — 새 규칙이 막는 것은 대화 기록뿐이고 에이전트가 정상적으로 쓰는 `memory/`는 열림
- 2026-12-17 확인 못 함: 새 대화 기록 보호 규칙은 실제 Claude Code 세션에서 돌려 보지 못함(이 세션의 hook은 실행기가 고정한 옛 guard). 단위 테스트는 실제 hook처럼 guard.mjs를 프로세스로 띄워 hook 입력(`transcript_path`)으로 확인함
- 2026-12-17 self-correct: `scripts/mistakes due`의 23묶음(root-test-scripts, auto-guard/still-blocked, records-cleanup·resume-and-list red, adopt-root-package, review-unify/auto-range)은 모두 다른 작업에서 나온 것으로 TASKS.md T-029가 처리함. 이 작업의 verify는 처음부터 VERIFIED라 새 실수 기록 없음 (by 자율 작업)
- 2026-12-17 verify: 커밋한 트리(54ee419)에서 이 세션 그대로 `scripts/verify` → VERIFIED (4 checks, 77 acceptance items, red 3개 통과, tests 593 -> 597, 증거 .pmaster/evidence/_run/20261216-213923-783-f52c), 실행기 env로 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 증거 .pmaster/evidence/_run/20261216-214309-686-8fe1) (human interventions: 0, none)
