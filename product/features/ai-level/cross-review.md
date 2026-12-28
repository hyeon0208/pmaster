## Review (plan) 2026-12-28 21:10 ai-level

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/git-config.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **계획에서 수정:** Enter의 의미가 충돌합니다. 일반 `ai`에서는 변경하지 않고, `auto`에서는 자동 병합을 선택합니다. 두 명령의 기본값과 EOF 동작을 명시하고 각각 검증하세요.
- **계획에서 수정:** 단계 판별이 모호합니다. 앞의 두 단계는 `needPR`을 유지하므로 그 값과 무관하게 판별할지 정하고, `mode`가 일치하지 않을 때의 표시도 명시하세요. 네 단계를 각각 실행한 뒤 다시 열어 같은 단계로 표시되는지 검증해야 합니다.
- **사람의 결정 필요:** 보호 브랜치 조건이 문서마다 다릅니다. intent는 `main` 또는 `dev`, acceptance는 PR이 필요한 `main`만 다룹니다. 권장안은 **직접 push할 수 없는 `main`과 `dev` 모두**에서 새 브랜치를 만드는 것입니다. 기존 브랜치 이름과 충돌할 때 중단할지 다른 이름을 만들지도 결정해야 합니다.
- **계획에서 수정:** 설정 파일의 기존 변경은 스테이지된 변경과 작업 트리의 변경 모두 포함하도록 명시하세요. 새 브랜치 생성이나 커밋이 실패하면 설정 변경을 유지하고 실패 사실과 다음 행동을 알려 주는 기준도 필요합니다.
- **계획에서 수정:** `aiLevel`과 함께 쓰면 거절할 필드를 열거하세요. `mergeInto`는 허용한다는 예외와 기존 답 파일의 호환성도 검증 대상에 포함해야 합니다.
- **계획에서 수정:** `CLAUDECODE`와 TTY 검사만으로는 “AI는 권한을 넓힐 수 없다”를 입증할 수 없습니다. 검증 가능한 환경 제한으로 표현하거나, 더 강한 보장에 필요한 신뢰 경계를 별도로 결정해야 합니다.

**fresh**

- **사람의 결정 필요:** 네 단계가 필요한지 다시 볼 만합니다. 대안은 기존 `fast`/`team`/`custom`을 유지하고 각 선택지의 설명만 쉬운 말로 바꾸는 것입니다. 권장안은 이번 단일 질문을 유지하되, 기존 방식과 두 체계의 관계를 명확히 하는 것입니다.

**structure**

- **사람의 결정 필요:** 답 파일의 `aiLevel`은 향후 호환성이 필요한 입력 계약입니다. 알 수 없는 값은 거절하고, 기존 git 필드와의 혼용 규칙을 고정하는 것을 권장합니다.
- **계획에서 수정:** 자동 병합 활성화 안내가 항상 `main`을 지목합니다. `mergeInto`를 유지하므로 실제 대상 브랜치를 안내하고, 설정을 커밋해도 대상 브랜치에 반영되기 전에는 적용되지 않는다는 점을 검증하세요.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance만 검토했습니다.

#### security-2: Claude sub-agent

1. (보안·높음) 답 파일의 `aiLevel: "auto"`로 AI가 스스로 자동 병합을 켤 수 있음
2. (보안·높음) `CLAUDECODE`와 터미널 확인만으로는 부족함. guard도 막아야 함
3. (목표·중간) 기능 브랜치에 커밋하면 그 작업을 자율 작업이 이어받지 못함
4. (보안·중간) `auto`의 Enter가 네 값을 켬. 전후를 보이고 입력이 끊긴 것은 Enter로 치지 않아야 함
5. (테스트·중간) 커밋이 실패하는 경우가 기준에 없음
6. (테스트·낮음) 비터미널 거절은 지금도 통과함. 가짜 터미널로 실패를 보여야 함
7. (사람의 결정) `mergeInto: dev`의 밤샘 자동 병합: 고를 수 없게 하는 것을 권함

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| Enter와 입력 끊김의 뜻 (bugs-1, security-2 4) | 받음 | 명령마다 표로 적고 전후 값을 보임 |
| 단계를 아는 법 (bugs-1) | 받음 | 단계의 값만 보고 `needPR`과 `mode`는 보지 않음. 다시 열어 확인하는 기준을 더함 |
| 보호 브랜치 조건, 이름 충돌 (bugs-1) | 받음 | 합치는 브랜치(main, dev)에서 같게 함. 이름이 있으면 중단하고 명령을 보임 |
| 스테이지된 변경, 실패 뒤 상태 (bugs-1, security-2 5) | 받음 | 기준에 더함 |
| 함께 쓰면 거절할 칸 (bugs-1) | 받음 | `mergeInto`만 함께 쓸 수 있음 |
| "넓힐 수 없다"는 증명할 수 없음 (bugs-1, security-2 2) | 받음 | guard도 막고, 표현을 낮추고, 한계를 적음 |
| 실제 대상 브랜치 안내 (bugs-1) | 받음 | PR 명령은 `mergeInto`로. 밤샘 자동 병합은 `mergeInto`가 main일 때만 고를 수 있어 어긋나지 않음 |
| 답 파일의 auto (security-2 1) | 받음 | 답 파일에서는 거절 |
| 기능 브랜치의 커밋 (security-2 3) | 받음 | 합치는 브랜치에서만 물음 |
| dev에서 밤샘 자동 병합 (security-2 7) | 받음 | 고를 수 없게 함. 의견 셋 가운데 둘과 이 검토가 같음(하나는 알리고 다시 묻기) |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| `fast`/`team`/`custom`을 두고 설명만 쉽게 바꾸기 | keep | 네 단계의 질문 하나는 사용자가 정한 방향임. 예전 방식은 "직접 정하기" 아래에 남김 |

