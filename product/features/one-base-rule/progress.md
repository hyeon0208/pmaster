# one-base-rule 진행 기록

T-027: 비교 기준(base) 규칙을 status와 verify에서 하나로, guard가 origin 추적 ref 옮기기를 막게. (③ 테스트가 PMX_AUTO_*를 물려받는 문제는 T-011에서 끝남)

- 2026-12-19 task: T-027
- 2026-12-19 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-19 review: plan 1 reviewers, 7 findings (6 fixed)
- 2026-12-19 decision: status가 verify의 resolveBase를 씀(T-014 규칙 그대로) — T-014의 결정과 테스트를 뒤집지 않고 로컬에서 합친 것을 맞게 봄 (by 자율 작업)
- 2026-12-19 decision: 기준 ref는 전체 이름(refs/heads/, refs/remotes/origin/)으로 읽음 — origin/main이라는 태그·브랜치가 추적 ref를 가림을 확인 (by 자율 작업)
- 2026-12-19 decision: guard는 update-ref만이 아니라 확인한 길을 함께 막음 — 하나만 막으면 같은 일을 다른 명령으로 그대로 함 (by 자율 작업)
- 2026-12-19 decision: 로컬 main·dev를 옮기는 길은 막지 않음 — 평소 쓰는 명령과 겹치고 작업 줄이 이미 있는 길로 적음 (by 자율 작업)
- 2026-12-19 decision: 갈라졌을 때만 status의 "이미 합쳐졌나"가 양쪽 TASKS.md를 봄 — 지금 맞게 보이는 squash 머지를 깨지 않음 (by 자율 작업)
- 2026-12-19 decision: 자율 작업 실행기의 짧은 이름 origin/main과 review·cross-review·session의 로컬 기준은 T-037로 — 이 작업 줄 밖이고 머지 관문은 자기 검토가 필요 (by 자율 작업)
- 2026-12-19 approved: acceptance (bug, 5 items) by 자율 작업
- 2026-12-19 red: 0536406 `test: one-base-rule acceptance criteria` — 다섯 기준 모두 실패(GITHUB_BASE_REF 있음·없음 둘 다), 회귀 테스트 둘(뒤처짐, 갈라짐)은 통과
- 2026-12-19 fix: status가 resolveBase를 씀, 기준 ref는 전체 이름, guard의 movesTracking. 관련 테스트 101개 통과, 일부러 망가뜨린 네 가지(짧은 이름, 갈라짐 무시, 늘 origin 먼저, 대소문자 구분)를 모두 테스트가 잡음
- 2026-12-19 성능: 단계 계산 47 ms → 약 95 ms(매 입력 한 번, 15회 평균). 문서가 적은 약 0.1초 안이라 그대로 둠
- 2026-12-19 verify: 커밋한 트리(8bafffb)에서 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 112 acceptance items, red 5개 통과, tests 633 -> 640, 증거 .pmaster/evidence/_run/20261219-104413-086-5932), `scripts/audit-run . --base origin/main` → PASS (human interventions: 0, none)
- 2026-12-19 남은 위험: guard는 첫 겹이라 스크립트 파일 안의 git, `git replace`, 로컬 main을 HEAD로 옮기는 길은 막지 않음. 자율 작업 실행기가 짧은 이름 origin/main을 쓰는 것은 T-037 ①에서 먼저 고쳐야 함
- 2026-12-19 확인 못 함: PR CI에서의 실행(로컬에서 GITHUB_BASE_REF=main으로 새 테스트만 확인함)
- 2026-12-19 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-19 fix: `git pull --stat`·`--strategy`까지 `--stdin`으로 잘못 막던 것을 고침(fetch에서만 봄). 열어 두는 목록에 두 줄을 더해 먼저 실패를 봄
- 2026-12-19 확인: 기존 status 테스트(resume-and-list, stage-records, status-language)와 verify-base를 GITHUB_BASE_REF=main으로 돌려 모두 통과. README·how-it-works 세 언어에는 guard가 막는 git 명령 목록이나 status의 기준 규칙이 없어 고치지 않음
- 2026-12-19 self-correct: due 23묶음은 모두 앞 작업에서 나온 것이라 T-029가 처리함. 이 작업에서 새로 쌓인 실수 기록은 없음
- 2026-12-19 verify: 마지막 코드 커밋(0bc92f4)에서 `scripts/verify --all` → VERIFIED (base main, 11 checks, 112 acceptance items, red 5개 통과, tests 633 -> 640, 증거 .pmaster/evidence/_run/20261219-105835-778-e4c7), `scripts/audit-run .` → PASS. 뒤의 커밋은 이 줄뿐 (human interventions: 0, none)
