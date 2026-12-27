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
| 기준을 두 폴더로 나누기 (security-2) | accepted | T-214의 기준은 auto-handover-work에 |
| 멈춘 뒤 다시 시작, 하위 명령이 맡긴 말이 됨 (security-2) | accepted | 마지막 stop보다 앞선 말과 하위 명령을 거절 |
| 절차와 정책이 T-214에 있음 (security-2) | accepted | handover-steps를 T-213으로 |
| 이미 도는 때 (security-2, bugs-1) | accepted | T-213은 거절, T-214은 기다리는 중이라고 알림 |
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

## Review (code) 2026-12-27 22:12 auto-handover

Reviewers: 3 (size large, range default, risky: scripts/lib/auto/hook.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| security-2 | security, structure | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |
| fresh-3 | fresh, tests | chief architect | Codex subscription (codex) |  |

### Opinions

#### fresh-3: Codex subscription (codex)

중요한 문제를 발견했습니다.

- **[높음] 승인 문장이 다른 세션의 작업 목록에 쓰일 수 있습니다.** `scripts/lib/auto/words.mjs:118`, `scripts/lib/auto/main.mjs:1878` — 저장소별 단일 `handover.json`을 hook이 쓰고 명령이 읽지만, 읽는 쪽은 호출 세션이나 요청과 대조하지 않습니다. 두 세션이 겹치면 한쪽 명령이 다른 쪽의 승인과 목록을 소비할 수 있습니다. 공유 파일 대신 요청별 일회용 승인과 명령을 원자적으로 연결하는 구조가 적합합니다.

- **[높음] “전부”가 작업 범위 밖의 단어에도 반응합니다.** `scripts/lib/auto/words.mjs:97` — 문장 전체에서 `all` 등을 찾으므로 “검토는 모두 끝났으니 이 대화의 작업을 자율작업으로 진행해줘”도 `TASKS.md` 전체를 허용합니다. 모델이 목록에 추가한 미논의 작업이 머지될 수 있습니다. 범위 표현을 별도로 해석하고, 전체 작업 위임이 명확하지 않으면 대화 범위로 제한하는 방식이 필요합니다.

- **[높음] 철회나 부정이 이전 승인으로 대체될 수 있습니다.** `scripts/lib/auto/words.mjs:92` — 취소 확인은 `자율 작업`을 포함한 후속 메시지만 검사합니다. “아까 맡긴 건 취소해”는 놓칩니다. 또한 “자율 작업을 시작하지 마” 자체도 시작 동사에 걸려 새 승인으로 선택될 수 있습니다. 승인과 철회를 별도 상태로 기록하고, 모호한 경우 시작하지 않는 구조가 필요합니다.

- **[테스트] 위 경계 조건이 검증되지 않습니다.** `scripts/test/auto-handover-words.test.mjs` — 테스트는 동일 문장에 자율 작업과 취소가 함께 있는 경우만 다루며, 동시 세션의 승인 교차와 범위와 무관한 “모두”도 검사하지 않습니다. 각각 실제 hook과 명령을 거치는 재현 테스트가 필요합니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 diff, intent, acceptance만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 두 창에서 맡기면 작업 목록이 섞일 수 있음 (fresh-3) | accepted | 목록 파일마다 기록을 따로 두고, 시작 바로 앞에서 다시 확인 |
| "전부"를 작업과 상관없는 말에서도 읽음 (fresh-3, bugs-1) | accepted | 맡기는 문장에서 작업을 가리킬 때만 셈 |
| 하지 말라는 말, 취소하는 말을 놓침 (fresh-3, bugs-1, security-2) | accepted | 그 문장과 뒤의 말에서 함께 봄. 평소 말투는 막지 않는지도 시험 |
| 위 경우의 테스트가 없음 (fresh-3) | accepted | 실제 hook과 명령을 거치는 테스트를 더함 |
| 보안 지적 5건 (security-2, 그중 1건은 bugs-1도) | accepted | 모두 수정하고 테스트를 더함 |
| 상관없는 질문의 "시작"에도 안내가 뜸 (bugs-1) | accepted | 질문이 시작 화면일 때만 알림 |
| 자연스러운 말을 거절함: "해놔", "처리해", "leave … to" (bugs-1) | accepted | 낱말을 더함 |
| 다른 폴더에서 부르면 까닭만 말하고 고칠 법이 없음 (bugs-1) | accepted | 절대 경로 명령을 알려 줌 |
| 실행기가 맡자마자 끝나도 시작했다고 함 (bugs-1) | accepted | 살아 있는지 확인한 뒤에만 시작했다고 함 |
| 2회차: 거절과 취소의 다른 표현을 놓침 (fresh-3 자리, bugs-1, security-2) | accepted | 부정하는 말이 있으면 거절하고 "묻지 말고" 같은 것만 예외로 함. 거절이면 AI가 명령을 부르지 않게 스킬에 적음 |
| 2회차: 상관없는 "취소 버튼"을 취소로 읽음 (bugs-1) | accepted | 기능 이름의 취소는 세지 않음 |
| 2회차: "위 작업 전부"도 모든 작업으로 봄 (fresh-3 자리) | accepted | 가리키는 말이 있으면 대화의 작업만 |
| 2회차: 같은 파일 이름을 쓰는 두 창 (fresh-3 자리) | accepted | 다른 창의 기록이면 시작하지 않음 |
| 2회차: 질문 글이 바뀌면 까닭이 안 나옴 (security-2) | accepted | 자율 작업을 묻는 질문이면 알림 |
| 2회차: 보안 지적 1건 (security-2) | accepted | 수정하고 테스트를 더함 |
| 3회차: 보고서의 "전체" 글이 문장 규칙으로 덮어써짐 (세 자리 모두) | accepted | 되돌리고, 규칙이 사람에게 보이는 글에 섞이면 실패하는 테스트를 더함 |
| 3회차: 미루거나 멈추라는 말("내일 시작하자", "잠깐만 기다려")을 놓침 (fresh-3 자리, security-2) | accepted | 낱말을 더하고 예외를 좁힘 |
| 3회차: 평범하게 맡기는 말이 막힘, 막힌 까닭이 틀림 (bugs-1) | accepted | 예외를 더하고, 부정하는 말 때문이면 그렇게 알림 |
| 3회차: "로그인 작업 전부"도 모든 작업으로 봄 (fresh-3 자리) | accepted | "남은", "나머지" 같은 말이 붙을 때만 |
| 3회차: 사람의 마지막 말 뒤에 AI의 줄이 없으면 거절하기 (fresh-3 자리) | rejected | 기록이 언제 적히는지 문서에 없어 맡기는 말까지 막을 수 있음. AI는 다음 도구를 쓰기 전에 그 말을 받고, 급하면 /pmx-auto stop이 이김 |
| 4회차: "자율작업 끝내줘", "중지해줘", "아니", "I'll do it later"를 놓침 (세 자리, 모두 급하지 않음) | accepted | 낱말을 더하고 예외를 더 좁힘 |
| 4회차: 명령이 도는 사이의 취소는 AI가 읽지 못함 (fresh-3 자리) | accepted | 위키의 한계에 적음. 급하면 /pmx-auto stop |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|

## Review (code) 2026-12-27 23:38 auto-handover

Reviewers: 2 (size small, range default, risky: scripts/lib/review/lineup.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Codex subscription (codex) |  |

### Opinions

#### fresh-2: Codex subscription (codex)

제공된 변경 내용에서 중요한 문제는 발견하지 못했습니다. `transcript-lines.mjs`를 위험 파일 분류와 기존 테스트 목록에 함께 추가했으며, 예문 변경도 문서 규칙에 맞습니다.

검토 범위는 제공된 자료로 한정됩니다. 전체 테스트가 실제로 무엇을 검증하는지는 발췌된 내용만으로 확인할 수 없습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent, acceptance, diff.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `handover-steps` 테스트가 `AGENTS.md`의 한국어 예문으로 줄을 찾아 실패함 (bugs-1) | accepted | 재현함. 테스트가 영어 문장으로 줄을 찾게 고침. 확인하는 내용은 그대로임 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|

