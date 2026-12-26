## Review (plan) 2026-12-26 23:43 leave-decisions

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/auto/person-decides.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그**

- **계획 수정:** `no-way-around`는 번호를 “다르게 적어도” 막는다고 하지만 검증 사례는 소문자만 다룹니다. 번호와 제목이 모두 바뀌거나 서로 다른 작업을 가리키는 경우, 중복 제목이나 일치하지 않는 제목이 있는 경우의 처리 기준이 필요합니다. 식별할 수 없거나 모호하면 거절하도록 정하고 테스트하세요.
- **계획 수정:** `TASKS.md`와 작업 파일의 의존성을 각각 확인하도록 했지만, 두 그래프를 번갈아 거치는 다단계 의존성과 순환 의존성의 처리가 빠져 있습니다. 두 의존성을 합쳐 전이적으로 탐색하고 순환에서도 종료하는 사례를 추가하세요.
- **계획 수정:** 확인되지 않은 기능 작업에 의존하는 작업도 제외한다는 intent와 달리, `behind-decision-left-out` 검증 단계는 `[decision]`만 명시합니다. 해당 결정 작업이 목록에 없는 경우와 다단계 의존성도 검증하세요.
- **계획 수정:** 제외된 줄을 삭제하면 시작을 막는 기준에 삭제를 어떻게 감지하는지, 기존 준비 화면이나 승인 기록의 재사용을 어떻게 처리하는지가 없습니다. 표시 내용과 승인 대상을 연결하는 검증 기준 및 테스트를 명시하세요.

**목표·제품 정책**

- **사람의 결정 필요:** 실행 중 `add-task`는 범위 밖이므로 같은 결정 작업이 실행 중 추가될 수 있습니다. 선택지는 이번 범위에 차단을 포함하거나 현재 예외를 명시적으로 수용하는 것입니다. 목표가 “사람이 정할 작업은 자율 작업에서 빼기”인 만큼 **차단 포함**을 권합니다.
- `product/PRODUCT.md` 내용이 제공되지 않아 제품 정책 부합 여부는 판단할 수 없습니다.

**보안·데이터**

- **계획 수정:** 의존성이나 intent 파일이 누락·손상되어 확인할 수 없을 때 통과시키면 우회될 수 있습니다. 해당 경우 거절하고 원인을 표시하는 기준을 추가하세요.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance만 사용했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 번호와 제목이 모두 다르면 거절 (bugs-1) | 거부 | `TASKS.md`에 없는 기능도 정상 작업임. 한계로 적음 |
| 두 depends를 이어서, 순환 (bugs-1, fresh-2) | 받음 | 기준에 더함 |
| 확인이 남은 기능에 걸린 작업 (bugs-1) | 받음 | 기준에 더함 |
| 화면과 승인의 연결 (bugs-1), 앞서 준비한 화면 (fresh-2) | 받음 | 연결은 start-binding이 이미 함. 거절할 때 옛 화면을 지움 |
| 도는 중의 add-task도 막기 (bugs-1) | 다음 작업 | decide의 위험 관점도 다음 작업으로 권함. TASKS.md에 남김 |
| 읽을 수 없는 파일 (bugs-1) | 일부 | 읽기 오류는 prepare가 실패로 끝남. 파일이 없는 것은 정상(새 기능) |
| origin/main 기준으로 읽기 (fresh-2) | 받음, 넓힘 | 이 폴더와 origin/main을 모두 봄 |
| 같은 제목 비교, 줄 앞의 태그만, 틀을 보는 기준 (fresh-2) | 받음 | 기준과 고침에 더함 |
| 자율 작업이 정한 결정의 표시 (fresh-2) | B | decide의 의견과 같음: 자기 이름을 적고 막지 않음 |
| 확인 하나가 남으면 기능의 작업 모두 (fresh-2) | A | T-110이 그렇게 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| `[decision]`과 depends만 보기 | 그대로 | T-110이 확인이 남은 기능도 말함. 더하는 코드가 작음 |

