## Review (plan) 2026-12-27 20:37 auto-handover

Reviewers: 2 (size normal, range default, risky: 사람의 승인 없이 main에 머지하는 일을 누가 시작할 수 있는지를 바꿈)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그**

- **계획 수정:** “시작했다”는 실행기가 작업을 맡은 뒤에만 말해야 하지만, 이미 실행 중이면 대기열에 넣습니다. 대기 중에는 “접수·대기 중”이라고 알리고, 실제 시작과 실패는 별도로 기록·확인하도록 기준을 나누세요.
- **계획 수정:** AI는 자연어 뜻을 판단하지만 hook은 지정된 표현만 찾습니다. 유효한 맡김 문장이 거절될 수 있고, 질문·금지 문장에 표현이 포함되어도 hook이 승인할 수 있습니다. 지원 문구와 의미 검증의 책임을 명확히 하고 양쪽 사례를 검증하세요.
- **계획 수정:** 기록을 못 읽으면 `/pmx-auto`를 안내하지만, 이 명령도 같은 출처 확인을 사용합니다. 기록을 못 읽는 경우 실제로 가능한 복구 경로와 오류 안내를 정하세요.
- **계획 수정:** “전부” 범위와 대화 범위, 작업별 출처 브랜치, 제외 사유가 실제 선택 결과와 일치하는지 검증 기준이 없습니다. 관련 사례를 추가하세요.
- **사람의 결정 필요:** AI가 바꾼 파일과 다른 변경이 한 파일에 섞이면 안전하게 구분하기 어렵습니다. 해당 파일을 제외하고 알릴지, 작업 전체를 보류할지 선택해야 합니다. **작업 전체 보류**를 권합니다.

**새 관점**

- **사람의 결정 필요:** 별도 자연어 승인 경로를 추가하는 대신 기존 `/pmx-auto`에 범위 자동 작성과 백그라운드 시작만 추가할 수 있습니다. 자연어 한마디를 유지할지, 명령 하나로 단순화할지 선택해야 합니다. 기존 경로 확장을 권합니다.

**구조·운영**

- **사람의 결정 필요:** 비공식 대화 기록 의존은 아직 승인되지 않았고, 기록 형식 변경 시 시작이 중단됩니다. 이를 수용할지 공식적으로 확인 가능한 승인 수단을 택할지 결정해야 합니다. **공식 수단을 우선** 권합니다.
- **계획 수정:** 중복 호출, 큐 등록과 시작·중지의 경합, 프로세스 재시작 후 복구를 명시하세요. 실패 시 다음 작업을 시작하는 정책에는 앞 작업 결과에 의존하는 작업의 처리 기준도 필요합니다.
- **계획 수정:** 승인·대기·시작·실패·중지의 로그와 알림 대상, 시작 확인 제한 시간, 오래 대기한 작업의 처리 기준을 정하세요.

사용: 독립 검토, 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance만 확인했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 기준을 두 폴더로 나누기 (security-2) | accepted | T-211의 기준은 auto-handover-work에 |
| 멈춘 뒤 다시 시작, 하위 명령이 맡긴 말이 됨 (security-2) | accepted | 마지막 stop보다 앞선 말과 하위 명령을 거절 |
| 절차와 정책이 T-211에 있음 (security-2) | accepted | handover-steps를 T-210으로 |
| 이미 도는 때 (security-2, bugs-1) | accepted | T-210은 거절, T-211은 기다리는 중이라고 알림 |
| 출처의 허용 목록과 실제 견본 (security-2) | accepted | human만 받음 |
| 대화 기록 위조 (security-2) | accepted | ⚠ 결정의 비용과 위키의 한계에 적음 |
| 목록 바꿔치기 (security-2) | accepted | hook이 읽은 내용을 승인에 저장 |
| 맡긴 문장이 공개됨 (security-2) | accepted | 비공개로 확인된 저장소에서만 보고서에 실음 |
| autoCommit false (security-2) | accepted | 그 작업을 빼고 알림 |
| 줄의 재확인, 경합과 앞 작업 결과 (security-2, bugs-1) | accepted | 차례가 되면 준비와 사람이 정할 작업을 다시 봄 |
| hook이 뜻도 볼까 (bugs-1, security-2) | accepted | 넓은 낱말 목록. 자는 사람에게는 놓치는 것도 비용이라 좁히지 않음 |
| 범위를 hook이 강제 (security-2) | accepted | 맡긴 말보다 앞선 대화에 나온 작업만 |
| 실패 뒤 다음 시작 (security-2, bugs-1) | accepted | 안전 정지와 한도에서는 줄도 멈춤 |
| 기록을 못 읽을 때의 길 (bugs-1) | accepted | 보통 창의 /pmx-auto는 창의 표시로 확인 |
| 한 파일에 섞인 변경 (bugs-1) | accepted | 그 작업을 빼고 알림 |
| 비공식 기록에 기댐 (bugs-1, security-2) | question | 공식 문서에서 hook에 출처를 주는 칸을 찾지 못함. 사람에게 물음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| /pmx-auto에 범위 자동 작성과 백그라운드 시작만 더함 (bugs-1) | keep | 사용자가 명령어와 버튼 없이 말 한마디를 원함. 백그라운드 시작은 window-any로 함께 함 |

