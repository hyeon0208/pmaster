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
