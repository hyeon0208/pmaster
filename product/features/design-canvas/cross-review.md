## Review (plan) 2026-12-28 05:33 design-canvas

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/protected-paths.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### bugs

- **계획에서 수정:** `dc-apply`는 시안 파일이 없으면 실패하고, 같은 작업의 시안이 없으면 성공한다고 합니다. 작업에 등록된 시안의 파일이 누락된 경우만 실패하고, 등록된 시안 자체가 없으면 성공하도록 구분하세요.
- **계획에서 수정:** 화면 속 버튼과 여러 갈래 중 오른쪽 화살표가 어느 화면으로 가는지, 뒤로 간 뒤 새 경로를 선택하면 이력이 어떻게 되는지 정의하세요. 시안이 없는 다음 화면에서는 현재 화면을 보여 주는지도 명시해야 검증할 수 있습니다.
- **계획에서 수정:** 순환·합류·여러 시작점이 있는 흐름의 배치와 ‘앞으로/돌아가기’ 판정이 불명확합니다. 지원할 그래프 형태와 잘못된 흐름의 오류 기준을 정하세요.
- **사람의 결정 필요:** 승인된 디자인이 현재 화면이라는 원칙과, 작은 기능은 승인 없이 현재 화면을 수정한다는 추정이 충돌합니다. 작은 변경에도 승인을 요구하거나 예외를 인정할 수 있습니다. **기존 화면 변경에도 승인을 요구**하는 쪽을 권합니다.

### fresh

- **사람의 결정 필요:** 기존 화면을 옮기지 않으면 서비스 전체를 한눈에 본다는 목적은 당분간 달성되지 않습니다. 신규·변경 화면만 점진적으로 표시하거나, 주요 기존 화면부터 수동 등록할 수 있습니다. **주요 흐름만 먼저 수동 등록**하는 편을 권합니다.
- **사람의 결정 필요:** iframe 통신, 상태 전환, 따라가기까지 한 번에 만들거나, 먼저 정적 흐름과 확대 보기만 제공할 수 있습니다. **정적 흐름부터 검증**하면 필요한 상호작용을 확인한 뒤 범위를 정할 수 있습니다.

### structure

- **계획에서 수정:** `file://` 검증은 Chrome 한 환경뿐입니다. 지원 브라우저와 실제 브라우저에서 검증할 항목을 정하세요. 아울러 sandbox 없는 iframe의 메시지 발신자 검증과 외부 요청 검사 범위도 명시해야 합니다.
- **계획에서 수정:** `apply`의 다중 파일 변경 중 실패 시 복구, 승인 여부 확인, 삭제·동시 작업 충돌 처리 기준을 정하세요. 이는 데이터 손실과 승인되지 않은 반영을 좌우합니다.

사용: 독립 리뷰, 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance만 확인했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| apply가 시안 파일이 없을 때와 시안이 없을 때를 나눔 (bugs) | 받음 | 완료 기준에 적음 |
| 화살표와 이전, 시안 없는 다음 화면의 동작 (bugs) | 받음 | 완료 기준에 적음 |
| 순환, 합류, 여러 시작점 (bugs) | 받음 | intent "흐름의 모양" |
| 작은 기능이 승인 없이 지금 화면을 고침 (bugs, security) | 허용하고 표시함 | 의견 3개가 허용을 권함. 화면에 "디자인 승인 없이 고침"과 작업 번호가 보이게 함 |
| Chrome만 확인함 (structure, tests) | 일부 받음 | Safari는 이 컴퓨터의 설정을 바꿔야 자동으로 열 수 있어 확인 못 함으로 적음 |
| 메시지를 보낸 곳, id 검사 (structure, security) | 받음 | 완료 기준에 적음 |
| apply의 실패와 승인 (structure, security) | 받음 | 모두 확인한 뒤에 쓰고, 승인 줄이 없으면 멈춤. 덮어쓴 파일은 git에 있음 |
| CSP를 뺀 까닭이 틀림 (security) | 받음 | `file:`을 적으면 됨. CSP 줄을 두고 검사함 |
| 글 속 `</script>` (security) | 받음 | 시험하고, 쓸 때 `<`를 `\u003c`로 적음 |
| 무엇으로 시험하는지 (tests) | 받음 | intent "시험" |
| 끌기, 승인 대기 표시가 기준에 없음 (tests) | 받음 | 기준에 더함. 휴대폰 크기와 어두운 화면은 Chrome에서 봄 |
| 서비스 전체가 아님을 알림 (goal) | 받음 | 요약에 올리고 캔버스에 한 줄 보임 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 주요 기존 화면을 먼저 손으로 등록 | keep | 옛 페이지를 옮기지 않기로 사람이 정함. 고칠 때 하나씩 들어감 |
| 움직이지 않는 흐름부터 만들기 | keep | 크게 보기와 따라가기는 사람이 정한 시안에 있음 |

