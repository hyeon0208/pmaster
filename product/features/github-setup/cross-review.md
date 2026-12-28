## Review (plan) 2026-12-28 23:58 github-setup

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/guard.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획에서 수정:** `main` push 성공 후 `dev` push가 실패하면 재실행 시 “origin에 main이 있음 → 규칙만”으로 분기해 `dev`를 영구히 건너뜁니다. 각 push와 규칙 적용 실패 지점을 명시하고, 같은 명령으로 미완료 작업을 이어 가는 검증 사례를 추가하세요.
- **계획에서 수정:** “비밀 값이 있으면 아무것도 올라가지 않는다”는 약속과 검사에서 제외되는 `committedEnvFiles`가 충돌합니다. 제외 파일에 대한 검사의 한계를 성공 기준과 안내에 명시하세요.
- **사람의 결정 필요:** 기존 규칙이 도구가 만든 규칙과 *동일*해도 사람이 만든 것일 수 있습니다. 동일한 모양이면 수정할지, 소유 여부를 증명할 수 없으면 보존할지 선택해야 합니다. **보존을 권장합니다.**
- **계획에서 수정:** 생성 성공 후 origin 설정 전에 실패하는 경우와 push 직전 검사 대상 커밋이 바뀌는 경우의 재시도·push 동작을 명시하세요. 빈 origin에 이미 저장소가 있는데 “저장소도 만들지 않는다”는 기준도 구분해야 합니다.

**새 관점**

- **사람의 결정 필요:** 기존 공개 저장소에서 추가 확인을 요구하므로 “공개·비공개만 묻는다”와 “기존 프로젝트는 아무것도 묻지 않는다”가 모두 예외를 가집니다. 현재 예외를 유지하거나, 초기 생성과 기존 저장소 설정을 별도 명령으로 나눌 수 있습니다. **공개 push 확인을 유지하고 예외를 명시하길 권장합니다.**
- **사람의 결정 필요:** 더 작은 대안은 저장소 생성·push는 기존 GitHub 도구에 맡기고 이 기능은 보호 규칙 설정만 담당하는 것입니다. 다만 현재의 단일 명령 목표와는 다릅니다. **목표가 초기 설정 단순화라면 통합 명령을 유지하길 권장합니다.**

**구조 관점**

- **계획에서 수정:** “AI는 쓸 수 없다”는 환경 변수와 guard 검사만으로 모든 AI 실행 경로를 증명할 수 없습니다. 보장할 실행 환경과 우회 가능성을 명시하세요.
- **계획에서 수정:** 요금제 제한과 권한 부족 등 다른 거절을 구분하는 기준, ruleset 감지 실패 시 동작, 필수 CI 검사 식별 실패 시 동작을 정하고 테스트하세요.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| main만 올라가고 dev가 실패하면 dev를 영구히 건너뜀 (bugs-1) | 받음 | 둘을 한 번에 올림(`--atomic`) |
| 비밀 값 약속과 `committedEnvFiles`가 충돌함 (bugs-1) | 받음 | 성공 기준의 말을 고치고 한계에 적음. 이름은 질문 앞에 보임 |
| 똑같은 규칙도 사람이 건 것일 수 있음, 보존 권함 (bugs-1) | 받지 않음 | 막던 것은 그대로 막고 PR 필수만 더함. 의견 셋이 정확히 같을 때 바꾸는 데 찬성함. 한계에 적음 |
| 만든 뒤 origin을 적기 전에 끊김, push 직전 커밋이 바뀜 (bugs-1) | 받음 | 더하는 명령을 보임. 검사한 커밋 번호를 올림 |
| AI가 쓸 수 없다는 것을 다 보장하지 못함 (bugs-1) | 받음 | 한계에 적음 |
| 요금제 거절과 다른 거절의 구분, ruleset과 검사 이름을 못 읽을 때 (bugs-1) | 받음 | 기존 `branchRules`의 구분을 쓰고 표와 기준에 적음 |
| 없는 ref와 옛 git에서 비밀 값 검사가 통과함 (security-2) | 받음 | 없는 ref는 직접 돌려 0으로 끝나는 것을 봄. 커밋 번호로 부르고 옛 git이면 멈춤 |
| 비어 있는 비공개 origin이 남의 저장소일 수 있음 (security-2) | 받음 | 다른 계정의 것이면 묻고, 실제로 올릴 주소를 확인함 |
| 거절이 명령 입구에만 있음 (security-2) | 받음 | 뒤의 함수도 `requirePerson`을 부름 |
| 이메일이 공개되고 커밋 메시지는 검사하지 않음 (security-2) | 받음 | 이메일은 질문 앞에 보이고, 메시지는 한계에 적음 |
| 필수 검사가 모호함 (security-2) | 받음 | 두 이름을 적음 |
| Enter가 비공개인 것은 사용자 결정이 아님 (security-2) | 받음 | "AI가 혼자 정한 것"으로 옮김 |
| 구현 없이 통과할 수 있는 기준 (security-2) | 받음 | 테스트가 까닭 문구까지 봄. 실제 GitHub는 "확인 못 함"으로 적음 |
| AI의 `gh repo create`를 지금 막을지 (security-2) | 막음 | `decide`의 의견 셋이 같음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 저장소 만들기와 기존 저장소 설정을 두 명령으로 나눔 (bugs-1) | keep | 실패한 뒤 이어 가려면 한 명령이 상태를 봐야 함. 예외는 기획에 적음 |
| 만들기와 push는 `gh`에 맡기고 규칙만 함 (bugs-1) | keep | 사용자가 한 번에 하는 것을 원함 |

