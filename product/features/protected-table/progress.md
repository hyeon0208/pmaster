# protected-table 진행 기록

T-030: 보호 파일 목록을 표 하나에서 만들기(②③④).

- 2026-12-22 task: T-030
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 작은 기능: 표의 칸 하나, 쓰지 않는 내보내기 하나, 테스트 하나만 바뀌고 새 API·라이브러리·되돌리기 어려운 결정 없음
- 2026-12-22 review: plan 1 reviewers, 8 findings (7 fixed)
- 2026-12-22 decision: ④는 소스 글 방식을 지우지 않고 실행 기록을 더함(작업 줄의 "대신"과 다름) — 한 번 실행은 가지 않은 갈래를 못 봐 승인된 core-closure 기준이 약해짐, 의견 셋과 검토자 일치 (by 자율 작업)
- 2026-12-22 decision: 표의 행에 owners를 두고 CODEOWNERS는 guard.mjs에서 표로 만들며 경로 줄은 그대로 — 목록이 하나가 되고 업데이트가 약화로 세지 않음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: acceptance.json은 같은 표의 guard: false 행 하나 — 검토만 받는 파일이고 따로 목록을 두면 다시 둘이 됨 (by 자율 작업)
- 2026-12-22 decision: PROTECTED를 없애고 CODEOWNERS 머리말의 그 낱말은 사람 할 일(T-059)로 남김 — 자율 작업은 .github/를 고칠 수 없음 (by 자율 작업)
- 2026-12-22 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-22 red: 4a2f5ea — 여섯 테스트 모두 실패(표에 owners 없음, guard: false 행 없음, PROTECTED가 남음, 기록기 없음)
- 2026-12-22 decision: 복사본에서 TASKS.md와 product/features/를 뺌 — 넣으면 복사본의 Stop hook과 verify가 이 저장소의 기준을 모두 돌리고 이 테스트를 다시 부름(120초를 넘김을 확인) (by 자율 작업)
- 2026-12-22 fix: 표에 owners·needs와 acceptance.json 행(guard: false), guard.mjs의 CODEOWNERS는 표에서 만듦, PROTECTED 없앰, 실행 기록 도우미와 테스트. 기록된 파일에서 ⚠가 빠진 것은 없었음. json-schema를 ⚠ 목록에서 일부러 빼면 새 테스트가 잡음을 확인
- 2026-12-22 verify: 3704841에서 `scripts/verify` → INCONCLUSIVE: 이 기능의 3개를 포함한 183개 기준과 red 3개는 통과, tests 754 -> 760. root-test-scripts만 flaky(첫 실행에서 기존 테스트 hung-check-named 하나 실패). 원인: 컴퓨터 부하로 npm이 테스트의 제한 3초 안에 뜨지 못함, 이 변경과 무관(T-054에 적음) (human interventions: 0, none)
- 2026-12-22 verify: 부하가 내려간 뒤 같은 코드로 다시 `scripts/verify` → VERIFIED (4 checks, 183 acceptance items, red 3개 통과, tests 754 -> 760, 증거 .pmaster/evidence/protected-table/20261222-081045-294-c34e), `scripts/audit-run` PASS (human interventions: 0, none)
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-22 확인 못 함: Linux에서 실행 기록 테스트(closure-by-running)가 도는지 — macOS에서만 돌림, 실행기의 CI가 확인함
- 2026-12-22 self-correct: nothing due
- 2026-12-23 approval: #81을 마무리해 새 PR로 올림 ("추천데로해", hyeonjun)
- 2026-12-23 task: T-030
- 2026-12-23 reviewers: 1-5 (by hyeonjun, 기본값)
- 2026-12-23 approved: intent and acceptance (3 items) by hyeonjun ("추천데로해": #81의 지적을 고쳐 마무리하기로 함. closure-by-running에 "일을 한 흔적" 조건을 더함)
- 2026-12-23 fix: #81 검토의 지적 7건 가운데 6건 반영. ④를 대신이 아니라 더한 것은 그대로(승인된 core-closure가 소스 따라가기를 요구함)
- 2026-12-23 tests: 관련 테스트 통과, 입구 6개를 일부러 일찍 끝내면 모두 실패함을 확인. 전체 scripts/verify와 Linux는 CI에서
- 2026-12-23 review: code 3 reviewers, 6 findings (4 fixed)
- 2026-12-23 self-correct: nothing due
- 2026-12-23 re-review: CLEAR (content:a82251732d45)
- 2026-12-23 re-review: CLEAR (content:57004a910ebc)
- 2026-12-23 re-review: CLEAR (content:5c3ae5d2dffc)
