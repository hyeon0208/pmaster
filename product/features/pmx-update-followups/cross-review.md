## Review (plan) 2026-12-18 16:32 pmx-update-followups

Reviewers: 1 (size normal, range 1 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| CI 규칙 구멍 4가지·step 짝짓기 | 받아들임 | 본문 같음으로 바꿔 모두 닫힘 |
| Unreleased에 남은 WEAKER 줄 | 받아들임 | Unreleased도 읽고, 절이 없으면 알림 |
| .gitignore 블록 자리·new의 뜻·check-ignore 비교 | 받아들임 | intent 4, 기준에 추가 |
| v1.0.0 normalize·대체 경로·방식 표시 | 받아들임 | intent 5, 기준에 추가 |
| 서명 확인 불가 = 거절, gpg.ssh.program, refs/tags | 받아들임 | intent 3, 기준에 추가 |
| 실제 verify 실행 조건 | 받아들임 | intent 7 |
| guard 오탐 기준, 빈 값 대입 | 받아들임 | intent 8, 기준에 추가 |
| --test-name-pattern은 맞는 테스트가 없어도 exit 0 | 그대로 둠 | 저장소 모든 기준이 쓰는 방식이고 verify의 red 검사가 처음에 "이미 통과"로 잡음 |
| 사람이 정할 것 5개 | decide로 | questions-2.md, 추천안 채택, 범위는 한 작업 |

