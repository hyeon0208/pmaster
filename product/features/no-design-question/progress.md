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
- 2026-12-23 re-review: CLEAR (content:d995db8039ef)
- 2026-12-23 위 key는 패치를 적용한 내용의 key임. 적용 뒤 progress.md 말고 다른 파일이 바뀌면(main 합치기 포함) 다시 보기가 필요함. 패치가 T-068을 Completed로 옮기므로 승인 줄을 먼저 더하고 적용할 것
- 2026-12-23 approved: intent and acceptance (3 items) by hyeonjun (밤 보고의 결정에 "5번 제외하고 추천대로"라고 답함. 보호 파일 패치 .pmaster/corrections/T-068/check.patch도 승인)
- 2026-12-23 결정 by hyeonjun: 프론트엔드가 없는 프로젝트는 마법사와 `/pmx-start`에서 design을 none으로 함. 답 파일과 --adopt는 그대로(없으면 ai). 이에 필요한 `scripts/lib/install/{answers,wizard}.mjs`와 `.claude/skills/pmx-start/SKILL.md` 수정도 승인. 완료 기준의 단계 4개를 더함(항목과 verify는 그대로)
- 2026-12-23 최신 main(93109e3) 위로 옮김: 브랜치 feat/T-068-design-question, 자기 커밋 3개를 cherry-pick
- 2026-12-23 red: 새 단계의 테스트까지 4개 실패 확인
