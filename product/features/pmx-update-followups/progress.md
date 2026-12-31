# pmx-update-followups 진행 기록

T-035: T-018(pmx-update)에서 미룬 ①②③④⑤⑦⑧⑩.

- 2026-12-18 task: T-035
- 2026-12-18 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-18 인터뷰 생략: T-035 줄이 무엇을 왜 하는지 적고 있음
- 2026-12-18 decision: 질문 8개(`questions.md`)를 `scripts/pmx-auto decide`에 물어 추천안으로, 검토자 조건을 더함 — 자세히는 intent의 결정표·결정 절 (by 자율 작업)
- 2026-12-18 review: plan 1 reviewer, 13 findings (7 fixed, 1 kept, 5 to decide)
- 2026-12-18 decision: 검토가 사람에게 남긴 5개와 CHANGELOG 절 없음(`questions-2.md`)을 decide에 다시 물어 추천안으로 — CI는 본문 같음, `--dump-plan`, 준비 worktree는 허용 목록, 한 작업·나눈 커밋, 열쇠 등록은 다음 태그 전 사람 작업 (by 자율 작업)
- 2026-12-18 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-18 red: 8개 기준 모두 구현 없이 의도한 이유로 실패(guard는 첫 우회 명령, real-verify는 블록 없음 — 실제 verify는 VERIFIED까지 약 6초)
- 2026-12-18 구현: 서명(`update/signature.mjs`·`allowed_signers`), guard(`envCodeBlock`·`unsetsMadeUp`·`stagingOpen`), CI 비교(`install/ci-changes.mjs`), 옛 planner(`install/old-plan.mjs`, `--dump-plan`), `declaredWeaker`·옮긴 hook(`movedScript`), init `.gitignore` 블록(`withIgnoreBlock`). ADR 0012·0013·0014
- 2026-12-18 decision: 옮긴 hook의 옛 스크립트 삭제도 약화로 세지 않음 — 안 그러면 같은 오탐이 "보호 파일 삭제"로 남음. 프로젝트가 옛 스크립트를 고쳤으면 약화로 셈 (by 자율 작업)
- 2026-12-18 decision: 강제 아닌 `git worktree remove`는 준비 worktree에도 허용 — 변경이 있으면 git이 거절하고, 합친 뒤 정리에 필요함 (by 자율 작업)
- 2026-12-18 verify: VERIFIED (base origin/main, 4 checks, 107 items, 8 red, tests 624 -> 633, 증거 .pmaster/evidence/pmx-update-followups/20261218-075028-343-de46)
- 2026-12-18 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-18 확인 못 함: 실제 릴리스 열쇠로 서명한 공식 저장소 태그(열쇠는 사람 몫, T-036), 공식 https clone으로 하는 업데이트(테스트는 로컬 원본), GitHub의 Linux CI에서 ssh-keygen·gitleaks로 도는 새 테스트
- 2026-12-31 task: T-036 (other)
- 2026-12-31 reviewers: default (by pmx-run)
- 2026-12-31 note: 사람의 결정만 남기는 T-058과 T-084도 이 브랜치에서 함께 닫고 기록을 여기에 모음. 코드는 바뀌지 않음
- 2026-12-31 approval: ADR 0013과 0014를 확정하고, T-058(`scripts/lib`를 기본 ⚠로 두기)은 하지 않고, T-084(로컬 되돌리기 예외)는 그대로 두고 닫음 (hyeonjun, 결정표를 보고 추천대로 정함)
- 2026-12-31 번호: 두 PR이 T-265를 함께 써서, 나중 것(쓰이지 않게 된 재개 코드 정리)을 T-266으로 바꿈. `scripts/lib/auto/main.mjs`의 주석 한 줄은 아직 T-265라고 적혀 있고, 그 코드와 함께 T-266에서 없어짐
- 2026-12-31 wiki: docs/wiki/decisions/guard.md, docs/wiki/decisions/check-speed.md, docs/wiki/decisions/update-and-records.md, docs/wiki/decisions/autonomous-judging.md, docs/wiki/architecture/autonomous-resume.md
- 2026-12-31 review: code 1 reviewers, 3 findings (0 fixed) — 모두 작음. T-107의 기획(`scripts-folders/intent.md`)이 말하는 "T-058의 예외 목록"은 생기지 않으므로 T-107을 할 때 뺌. `moved.md`의 옛 자리는 옮긴 때의 기록이라 둠
- 2026-12-31 self-correct: nothing due
- 2026-12-31 re-review: CLEAR (content:a0b5154a145f)
