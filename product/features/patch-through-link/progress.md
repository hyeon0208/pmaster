# patch-through-link 진행 기록

T-184: 링크를 거친 폴더에서도 guard가 patch 명령을 똑같이 판단함.

- 2026-12-27 task: T-184
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: 작지 않음 — 고치는 파일은 하나지만 명령을 막는 guard임
- 2026-12-27 decision: 적힌 경로와 실제 경로가 모두 밖일 때만 폴더를 프로젝트 밖으로 봄 — 독립 의견 셋이 모두 a. 지금 막는 것이 하나도 풀리지 않고, `isProtected`가 이미 두 경로를 봄 (by 자율 작업)
- 2026-12-27 decision: 프로젝트를 담은 바깥 폴더에서 주는 patch는 고치지 않고 T-191로 등록함 — 독립 의견 셋이 모두 a. 원인이 다르고 다른 저장소에 주는 평소 명령에 영향이 있어 따로 봐야 함 (by 자율 작업)
- 2026-12-27 review: plan 2 reviewers, 10 findings (8 fixed)
- 2026-12-27 approved: intent and acceptance (2 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-27 red: 두 항목의 verify가 모두 실패하는 것을 보고 기준과 시험을 커밋함
- 2026-12-27 `patchWrites`가 실제 경로로도 견주게 고침 → 2개 항목 실패 → 2개 항목 통과, guard를 쓰는 시험 파일 15개 통과 (human interventions: 0, none)
- 2026-12-27 decision: `gitTop`이 표기를 맞추는 코드는 그대로 둠 — 기획 검토의 의견대로 빼 보니 지금 막는 명령 하나가 풀려 되돌리고 시험을 더함 (by 자율 작업)
- 2026-12-27 확인 못 함: 전체 시험과 `scripts/verify`(CI가 돌림)
- 2026-12-27 확인 못 함: Linux(이 컴퓨터의 macOS에서만 돌림, CI가 Linux에서 돌림)
- 2026-12-27 self-correct: nothing due
