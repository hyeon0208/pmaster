## Review (plan) 2026-12-28 10:35 auto-merged-early

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획에서 수정:** 동시 자율 작업 중에는 마지막으로 받은 main을 쓴다는 가정이, GitHub main에만 있는 번호도 시작한다는 인수 기준과 충돌합니다. 최신 main을 읽을 수 없는 경우의 동작을 기준에 명시해야 합니다.
- **사람의 결정 필요:** 같은 번호의 제목이나 완료 상태가 두 목록에서 다를 때 어느 쪽을 신뢰할지 정해야 합니다. 선택지는 폴더 우선, main 우선, 충돌 시 중단입니다. 다른 작업을 실행하거나 미완료 작업을 누락할 수 있으므로 **충돌 시 중단**을 권합니다.
- **계획에서 수정:** squash·rebase 머지에서는 PR의 원래 커밋과 main의 머지 커밋이 다를 수 있습니다. “머지된 커밋 뒤의 변경”을 판별하는 기준과 중복 적용 방지 사례를 명시해야 합니다.
- **계획에서 수정:** 검사 중이나 머지 직전 사람이 머지하는 경합, GitHub 조회 실패, 미커밋 변경이 있을 때의 보류·재개 동작이 빠졌습니다. 확인 실패 시 성공 처리하지 않는 기준과 각각의 검증 사례를 추가해야 합니다.
- **계획에서 수정:** 추가 PR이 없거나 생성 전에 보류된 경우에도 보고서가 무엇을 표시할지 정해야 합니다. 현재 기준은 뒤에 고친 PR이 항상 나오는 것처럼 읽힙니다.

**새 출발 관점**

- **사람의 결정 필요:** 자동으로 후속 PR까지 머지할지, 변경을 보존하고 후속 PR만 열어 사람이 결정하게 할지 선택할 수 있습니다. 범위를 줄이고 예상 밖 머지를 피하려면 **후속 PR 생성 후 승인 대기**를 권합니다. 현재 자동 머지 목표와는 다른 제품 선택입니다.

**구조 관점**

- **계획에서 수정:** 원본 PR과 머지 기준, 후속 변경 위치를 재시작 후에도 복구할 수 있도록 기록할 항목을 명시해야 합니다. 조회 실패와 보류는 추적 가능한 로그로 남기되 보안 지적 내용은 공개 로그에 넣지 않아야 합니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance 기준만 사용했습니다.

#### security-2: Claude sub-agent

- 계획에서 고칠 것(보안): 보안 지적이 열린 채 머지된 것으로 끝나면 리더의 요약이 공개 이슈에 나감. 재개 때 브랜치가 없으면 완료 기준 확인이 빠질 수 있음. 다른 브랜치에 머지된 PR을 가려야 함. "사람이 머지했다"고 단정할 수 없음.
- 계획에서 고칠 것(목표): main을 받은 뒤, 리베이스 전에 물어야 함. GitHub가 답하지 않는 동안 하는 일. 보류로 끝나도 최종 점검이 돌아야 함. main을 새로 받지 않은 때의 안내. 제목이 다르면 main에서 시작하는 리더가 다른 작업을 만들 수 있음. main에서 끝난 번호.
- 계획에서 고칠 것(테스트): 지적이 있을 때와 없을 때를 나눔. 보류로 끝난 때의 CI도 시험함.
- 사람의 결정 필요: 보안 지적이 열린 채 main에 들어간 사실을 공개 이슈에 적을지(추천: 적지 않음).

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 도는 실행이 있을 때의 main (bugs-1, security-2) | 안내를 "이 폴더와 이 컴퓨터가 받은 main에 없는 번호"로 적음 | 도는 리더가 있으면 main을 받지 않는 규칙은 그대로 둠. 그 말은 두 때에 모두 맞음 |
| 제목이 다를 때 (둘 다) | main의 제목이 대화에 나왔을 때만 시작, 아니면 두 제목과 함께 뺌 | 다른 작업을 만들 수 있음 |
| main에서 끝난 번호 (security-2) | 빼고 알림 | 폴더가 뒤에 있어 사람이 몰랐을 수 있음 |
| squash·rebase와 중복 적용 (bugs-1) | GitHub가 말한 PR의 머리 커밋으로 나눔. 머지 커밋이 받은 main에 있을 때만 | 머지 커밋의 번호는 다름 |
| 경합, 조회 실패, 커밋하지 않은 파일 (둘 다) | 완료 기준에 넣음. 답이 없으면 하던 대로 하고 다음 확인 때 다시 물음 | 옛 브랜치에 올린 것도 다음 확인 때 새 PR로 나가므로 잃지 않음. 답이 없다고 보류하면 멀쩡한 밤을 버림 |
| 뒤의 PR이 없을 때의 보고서 (bugs-1) | 새 PR, 브랜치, 없음 셋으로 적음 | |
| 재개 때 적어 둘 것 (bugs-1) | PR, 주소, 머리 커밋, 머지 커밋을 봉인되는 작업 기록에 둠 | |
| 요약 누출 (security-2) | 완료 기준에 넣음 | |
| 재개 때 완료 기준 (security-2) | 머지된 PR의 머리 커밋과 견줌 | |
| 다른 브랜치에 머지 (security-2) | 머지된 것으로 세지 않음 | |
| 누가 머지했는지 (security-2) | "실행기가 머지하지 않음"으로 적음 | |
| 보류로 끝난 때의 최종 점검과 CI (security-2) | 완료 기준에 넣음 | |
| 보안 지적이 있다는 사실 (security-2) | 공개 이슈에 있다는 것만 적음 | decide 의견 셋 중 둘. 이슈만 보는 사람이 main이 안전하다고 믿는 쪽이 더 나쁨 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 후속 PR만 열고 사람의 승인을 기다림 (bugs-1) | keep | T-216이 뒤에 고친 것을 main까지 보내라고 했고, 새 PR도 같은 머지 관문을 거침 |

