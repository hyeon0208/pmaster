# auto-language 진행 기록

T-028: /pmx-auto 안내·시작 화면·보고서 글을 `docsLanguage`로.

- 2026-12-19 task: T-028
- 2026-12-19 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-19 작은 기능: /pmx-auto의 글만 바뀌고 새 API·표·라이브러리·되돌리기 어려운 결정 없음
- 2026-12-19 review: plan 1 reviewers, 9 findings (7 fixed)
- 2026-12-19 decision: 글 범위는 hook·시작 화면·진행 보기·실행기 글·보고서·pmx-config auto 소개 — 하나라도 빠지면 한국어가 섞임, 의견자 셋 같은 의견 (by 자율 작업)
- 2026-12-19 decision: 시작 승인은 prepare가 적은 언어의 질문·답 짝만 받고, 어긋난 시작 답은 시작하지 않았다고 알림 — 승인 조건은 좁게, 조용한 실패는 없앰 (by 자율 작업)
- 2026-12-19 decision: 검증하지 못한 것의 표시만 언어별(en `not checked:`, zh `未确认：`)로 하고 by 표시는 그대로 두되 보고서에서 뗌 — NOT VERIFIED 줄과 섞이지 않고 변경이 작음 (by 자율 작업)
- 2026-12-19 decision: 실행의 언어는 승인에서 와서 끝까지 같고, 없으면 지금 설정, 모르는 값은 en — 시작 화면과 보고서가 같은 언어, T-015와 같은 기본값 (by 자율 작업)
- 2026-12-19 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-19 red: ea10967 `test: auto-language acceptance criteria` — 글 표(text.mjs)가 없어 테스트 파일이 통째로 실패
- 2026-12-19 fix: 글 표 `scripts/lib/auto/text.mjs`(ko·en·zh)를 hook·main·report·watch·review·pmx-config가 씀. prepare가 시작 화면 전체를 출력. 기존 테스트는 설정에 ko만 넣고 기대 문구는 그대로
- 2026-12-19 확인: ko 출력 142개(보고서·요약·진행 줄·준비 확인·예상)를 바꾸기 전 코드와 견줘 다른 것 0개. prepare의 ko 출력은 시작 화면 전체로 바뀜(줄의 글은 같음)
- 2026-12-19 verify: 첫 실행 NOT VERIFIED — review.test.mjs의 auto-range 하나(설정에 언어가 없는 한국어 기대), 나머지 119개 기준·red 8개·검사 10개는 통과 → 그 설정에 ko를 넣음(기대 문구는 그대로) (human interventions: 0, none)
- 2026-12-19 확인: start-question 테스트는 시작 답으로 실행기를 실제로 띄운다. 임시 저장소에 scripts/가 없어 고정 복사 단계에서 바로 끝나고(runner.log) 남는 프로세스가 없음. gh도 실패하는 가짜로 바꿔 둠
- 2026-12-19 verify: 커밋한 트리에서 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 120 acceptance items, red 8개 통과, tests 640 -> 648, 증거 .pmaster/evidence/auto-language/20261219-120748-355-37be), `scripts/audit-run . --base origin/main` → PASS. 뒤의 커밋은 기록(TASKS.md, 이 파일)뿐 (human interventions: 0, none)
- 2026-12-19 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-19 self-correct: 이 작업의 실패 기록 2건(root-test-scripts, review-unify/auto-range, 원인 하나)에 원인을 적음. 두 묶음 모두 앞 작업들의 실패와 함께 쌓인 것이라 T-029가 처리함
- 2026-12-19 확인 못 함: en·zh 글을 원어민이 읽어 보지 않음
- 2026-12-19 확인 못 함: 실제 Claude Code 창에서 모델이 prepare가 출력한 시작 화면을 그대로 옮기는지(ko 포함, 틀이 SKILL.md에서 prepare로 옮겨짐). 어긋나면 시작하지 않고 그렇게 알림
- 2026-12-19 확인 못 함: en·zh 설정으로 실제 자율 작업을 끝까지 돌려 보지 않음(함수와 hook 단위 테스트만)
- 2026-12-19 남은 것: 첫 테스트 실행이 격리 전이라 ~/.pmaster/auto에 빈 시험 폴더 둘(auto-lang-LrjqIk-f906ae615a, auto-lang-YIeusF-bb48e18a79)을 남김. 보호된 곳이라 AI가 지우지 않음, 사람이 지워도 됨. 실제 실행 기록은 건드리지 않음
