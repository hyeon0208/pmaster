# shared-git-restore progress

- 2026-12-24 task: T-129
- 2026-12-24 approval: 기획 시작 (hyeonjun, "기획 시작해")
- 2026-12-24 확인: 바뀌는 승인 기준은 T-129가 적은 하나가 아니라 6개(기능 5개)임
- 2026-12-24 확인: 기록이 남은 실행 4번 가운데 함께 쓰는 `.git` 때문에 멈춘 적은 없음. 리더 둘이 함께 돈 밤은 아직 없음
- 2026-12-25 reviewers: default (by hyeonjun)
- 2026-12-25 approval: T-129를 T-131보다 먼저 함 (hyeonjun)
- 2026-12-25 approval: 사람의 `.git`이 바뀌면 멈추지 않고 보고서에 알림 (hyeonjun)
- 2026-12-25 review: plan 3 reviewers, 21 findings (0 fixed) — 처음 안(리더마다 자기 `.git`)에 대한 것. Codex는 사용 한도로 Claude가 대신함
- 2026-12-25 approval: 처음 안을 버리고, 바뀐 것을 시작 때 값으로 되돌린 뒤 계속함 (hyeonjun)
- 2026-12-25 확인: 임시 저장소에서 설정 4개와 표시 3개가 되돌아감. `.git/shallow`는 되돌리면 이력을 읽지 못해 되돌리지 않음
- 2026-12-25 review: plan 2 reviewers, 21 findings (19 fixed) — 되돌리고 계속하는 안에 대한 것. Codex는 사용 한도로 Claude가 대신함
- 2026-12-25 approval: 설정만 되돌리고 표시는 지금처럼 멈춤 (hyeonjun)
- 2026-12-25 approval: 설정이 바뀐 동안 만든 커밋은 보류하지 않고 보고서에 적음 (hyeonjun)
- 2026-12-25 approval: 되돌리기 전의 값은 실행 기록과 함께 최근 10개까지 둠 (hyeonjun)
- 2026-12-25 approved: intent and acceptance (5 items) by hyeonjun
- 2026-12-25 approval: 바뀌는 승인 기준 2개의 글 (split-work-run/`shared-git-who`, auto-criteria-first/`tracking-config-ignored`) (hyeonjun)
- 2026-12-25 확인: 구현 전에 새 기준 5개와 바뀌는 기준 2개(`shared-git-who`, `tracking-config-ignored`)의 명령이 모두 실패함. `else-stops`의 두 테스트(표시가 함께 바뀜, 설정을 읽지 못함)는 지금도 통과하는 동작을 지키는 것임
