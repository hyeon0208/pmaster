## Review (plan) 2026-12-29 01:47 leftover-tasks

Reviewers: 2 (size small, range 2-3 from --reviewers, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### bugs

- **계획 수정:** `record-rule`은 두 명 이상 검토한 기록만 다룹니다. 단독 검토에도 같은 양식이 생성되는지 확인하고, 생성된다면 같은 규칙을 적용하는 인수 기준을 추가하세요.
- **계획 수정:** `TASKS.md` 정리와 위키 링크 수정은 기능 범위에 있지만 인수 기준이 없습니다. 25개 삭제, 25개를 14개로 통합, 결정 항목 7개와 사람 요청 12개 보존, 삭제된 번호 참조 수정 여부를 확인하는 기준을 추가하세요.
- **사람의 결정 필요:** “실제로 생기는 문제”가 현재 재현된 문제만 뜻하는지, 일상 사용에서 발생이 확실한 미발생 문제도 포함하는지 모호합니다. **재현된 문제 또는 정상 사용 흐름에서 발생 조건과 피해를 구체적으로 설명할 수 있는 문제**를 권장합니다.

### fresh

- **사람의 결정 필요:** 세 곳에 같은 문장을 복제할지, 한 곳을 기준 규칙으로 삼고 나머지는 참조할지 선택해야 합니다. 장기적으로 규칙이 어긋나지 않도록 **기준 규칙 한 곳과 짧은 참조**를 권장합니다. 다만 생성된 기록이나 리더가 참조 내용을 실제로 볼 수 있어야 합니다.

### structure

- **계획 수정:** 통합으로 없어진 번호를 가리키는 위키 링크는 삭제만 하지 말고, 의미가 유지되면 통합된 작업 번호로 바꾸도록 명시하세요. 작업 추적 맥락이 사라지는 결정을 줄입니다.
- 운영 측면에서 추가할 중요한 로그·알림·성능 요구사항은 없습니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 계획과 인수 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 단독 검토의 기록에도 규칙 (bugs-1) | 받지 않음 | 1명이면 'Fresh start decision' 칸이 없음(`review.test.mjs`가 확인). 규칙은 pmx-review 본문이 인원과 상관없이 말함 |
| 목록 정리와 위키를 완료 기준으로 (bugs-1, security-2) | 받지 않음 | 한 번 하는 일이라 계속 도는 검사로 두지 않음. main과 줄 단위로 견준 결과와 없어진 번호 찾기의 결과를 progress.md에 적음 |
| "실제로 생긴다"의 뜻 (bugs-1) | 받음 | 재현했거나 평소 흐름에서 언제 생기는지 말할 수 있는 것 |
| 없어진 번호는 합친 번호로 바꿈 (bugs-1) | 받음 | 코드 주석도 넣음 |
| `fixPrompt`도 조건 없이 TASKS.md에 적게 함 (security-2) | 받음 | 코드에서 확인함. leader-rule에 넣음 |
| 보안 지적의 예외, 뚫는 방법을 적지 않기 (security-2) | 받음 | 공개 저장소. 두 기준에 넣음 |
| 실제 출력으로 검사, 옛 말이 없는지도 (security-2) | 받음 | leader-rule, record-rule |
| 2주 뒤 한 번 셈 (security-2) | 받음 | intent의 성공 기준 |
| 지운 것 가운데 보안 작업 T-164, T-165, T-117 (security-2) | 받음 | 사람이 정함(2026-12-29): T-164에 T-165를 합치고 T-117은 그대로 둠 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 규칙을 한 곳에 두고 나머지는 가리키기 (bugs-1) | keep | 검토 기록과 리더의 글은 그 자리에서 읽혀야 함. 짧은 한 문장이라 되풀이가 작고, 테스트가 셋이 같은지 봄 |

## Review (code) 2026-12-29 01:55 leftover-tasks

Reviewers: 3 (size normal, range 2-3 from --reviewers, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| security-2 | security, structure | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |
| fresh-3 | fresh, tests | chief architect | Codex subscription (codex) |  |

### Opinions

#### fresh-3: Codex subscription (codex)

- **승인된 의사결정 작업이 일반 작업에 합쳐졌습니다** — `TASKS.md`의 T-132는 삭제된 T-130의 내용을 포함하지만 `[decision]` 표시가 없습니다. 해당 내용은 승인된 완료 기준 변경을 사람이 먼저 결정해야 하므로, 자율 작업이 이를 일반 구현 작업으로 받아들일 위험이 있습니다. T-130을 별도 결정 작업으로 유지하는 편이 안전합니다.

- **작업 통합 과정에서 정지 지연 문제가 빠졌습니다** — `TASKS.md`의 T-123은 T-126을 합쳤다고 하지만 `gh` 호출 제한 시간만 다룹니다. 원래 T-126에는 봉인 작업이 응답 없는 origin을 기다리는 동안 사람의 정지와 다른 리더의 진행이 막히는 문제도 있었습니다. 위키에도 이 한계가 남아 있으므로, 해당 문제를 별도 작업으로 유지하거나 통합 범위에 명시할 필요가 있습니다.

- **완료 기준의 핵심 문구를 테스트가 충분히 확인하지 않습니다** — `scripts/test/leftover-tasks.test.mjs:14`의 검사는 피해와 발생 조건만 확인하고, 이미 재현했거나 평소 흐름의 발생 단계를 말할 수 있다는 정의와 저장소의 *어느 파일에도* 공격 방법을 적지 말라는 범위는 확인하지 않습니다. 실제 `LEFT_OVER`에도 파일 범위가 명시되지 않아 첫 지시만 받은 리더가 규칙을 좁게 해석할 수 있습니다. 각 생성 문구의 의미를 독립적으로 검증하는 사례가 필요합니다.

사용: 단독 검토, 에이전트·플러그인·스킬 없음. 참고: 제공된 intent, acceptance 및 diff만 확인했습니다.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 보안 작업 T-202, T-186, T-082가 지워짐 (security-2) | 받음 | 코드에서 확인함. main의 줄 그대로 되살림. 지운 줄 전부를 다시 읽었고 더는 없음 |
| 검토 기록 양식에 보안 예외가 없음 (security-2) | 받음 | 양식과 record-rule 테스트에 넣음 |
| 다시 쓴 T-052, T-196이 새 규칙과 어긋남 (bugs-1, security-2) | 받음 | 지킬 것만 남김 |
| 위키의 T-124 번호가 이제 맞지 않음 (security-2) | 받음 | 번호만 뺌 |
| T-126을 합쳤다는 말이 절반만 맞음 (bugs-1, fresh-3) | 받음 | `gh` 제한 시간만 합쳤다고 고침. 봉인은 최대 1분이라 작업으로 두지 않는다고 intent에 적음 |
| 리더의 글에 사람이 요청한 것의 예외가 없음 (bugs-1) | 받음 | 문장과 테스트를 더함 |
| T-111이 바뀐 까닭과 빠진 확인 (bugs-1) | 받음 | 스킬 목록 확인을 되살리고 까닭을 intent에 적음 |
| CHANGELOG에 줄이 없음 (bugs-1) | 받음 | 더함 |
| 저장소의 어느 파일에도 적지 않는다는 범위 (fresh-3) | 받음 | 세 글과 테스트에 넣음 |
| T-196이 합친 T-191의 일부가 빠짐 (security-2, 다시 보기) | 받음 | 빠진 것과 T-194의 워크스페이스 폴더를 T-196에 넣음 |
| T-132에 `[decision]` 표시가 없음 (fresh-3) | 받지 않음 | 합치기 전 T-130에도 없었음. "사람이 먼저 정함"은 그대로 있고, 승인된 기준은 실행기가 지킴 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|

