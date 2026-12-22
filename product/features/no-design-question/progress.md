# no-design-question progress

- 2026-12-23 task: T-068
- 2026-12-23 reviewers: 1-5 (by hyeonjun)
- 2026-12-23 작은 기능: 설치 마법사 한 곳만 바뀜(AI가 정함)
- 2026-12-23 review: plan 1 reviewers, 6 findings (4 fixed)
- 2026-12-23 작업 지시 by hyeonjun: 설치 마법사에서 디자인 도구 질문 빼기(요청 2026-12-22), 범위는 최소로, 기본값과 이미 있는 답 파일 유지, 검토자 1-5
- 2026-12-23 사람 승인 대기: 기획과 완료 기준 3개를 사람이 아직 보지 않음. 처음에는 범위를 적은 approved 줄을 썼으나 기계가 전체 승인으로 읽어 코드 검토 뒤에 뺌. 승인하면 `approved: intent and acceptance (3 items) by <사람>` 줄을 더함
- 2026-12-23 red: 새 테스트 3개 실패 확인(마법사가 묻고, 표시가 없고, 스킬 표에 있음)
- 2026-12-23 보호 파일: `scripts/lib/install/`과 `.claude/skills/pmx-start/`는 사람이 넣어야 함. 이 worktree는 guard가 막지 않지만(보호는 세션을 연 폴더에만 걸림) 물을 창이 없는 모드라 직접 고치지 않음. 구현 전체를 .pmaster/corrections/T-068/check.patch로 남기고 임시 사본에서 시험함
- 2026-12-23 review: code 3 reviewers, 11 findings (7 fixed)
- 2026-12-23 self-correct: nothing due
