## Review (plan) 2026-12-30 00:34 exact-test-names

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/verify/)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **fix in the plan** — 여러 테스트가 실패할 때 이름순 첫 하나만 서명에 쓰므로, 뒤쪽 실패가 바뀌어도 서명이 같습니다. “다른 테스트의 실패는 다른 서명”을 **단일 실패일 때**로 한정하고, 여러 실패의 정렬 기준과 선택 규칙을 테스트하세요.
- **fix in the plan** — Gradle XML의 쓰기 시각만으로 현재 실행의 결과임을 보장하기 어렵습니다. 타임스탬프 정밀도와 기존 파일 덮어쓰기를 포함해 판별 기준을 정하고 검증하세요. 동시에 실행하지 않아도 외부 Gradle 실행과 섞일 수 있다는 한계도 명시해야 합니다.
- **fix in the plan** — JUnit 모양의 수동 XML만 검증하면 실제 Vitest·Playwright·Gradle 설정이 보고서를 생성하는지 알 수 없습니다. 특히 Playwright와 `examples/example-domain/frontend/`에는 생성 검증이 빠져 있습니다. 실제 도구 실행을 추가하세요.
- **fix in the plan** — 테스트 밖 실패는 원인이 서명에 든다고 하지만 종료 코드만 바꾸는 경우에는 파일만 요구합니다. 이 경우의 원인과 서명 형식을 명시하고, 재시도마다 보고서가 격리되는지도 검증하세요.
- **fix in the plan** — 서로 다른 파일의 같은 테스트 이름을 구별하면서 실수 기록은 “이름으로” 중복 제거한다고 합니다. 파일을 포함한 식별자로 비교하도록 명시하세요.

**fresh**

- **needs the person's decision** — 모든 도구를 한 번에 지원할지, 먼저 대부분을 차지하는 단순 `node --test`만 지원하고 나머지는 기존 출력 방식으로 유지할지 선택이 필요합니다. **node부터 단계적으로 도입**하는 편을 권합니다. 도구별 보고서 설정과 실행 격리의 복잡도를 따로 검증할 수 있습니다.

**structure**

- **needs the person's decision** — 외부 연동용 `PMX_TEST_REPORTS`와 서명 형식은 문서화 후 변경 비용이 생깁니다. 공개 계약으로 유지할지 내부 구현으로 제한할지 정해야 합니다. **보고서 경로는 공개 계약으로 문서화**하고, 서명 형식의 안정성 범위도 명시하길 권합니다.
- **fix in the plan** — 손상·초과 크기 보고서를 조용히 무시하면 정확한 이름을 제공하는지 운영자가 알기 어렵습니다. 폴백 사유를 민감 정보 없이 한 번 알리는 기준과 대표 성능 검증을 추가하세요.

사용한 에이전트·플러그인·스킬: 없음. 참고: 제공된 intent와 acceptance 자료만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 여러 실패일 때 서명 규칙 (bugs-1) | 받음 | 기준을 한 테스트의 실패로 좁히고 이름순 첫 테스트를 확인함 |
| Gradle 시각만으로는 부족 (bugs-1), 찾는 폴더 (security-2) | 받음 | 동시에 돈 것은 읽지 않고, 밖에서 돌린 Gradle과 섞일 수 있음과 찾는 폴더를 적음 |
| 실제 도구로 확인 (bugs-1, security-2) | 일부 받음 | vitest는 기준에서 실제 실패로 확인. Playwright, Gradle, examples는 손으로 한 번 돌려 progress.md에 적음 |
| 종료 코드만 바꾸는 파일의 형식 (bugs-1) | 받음 | 원인이 없으므로 파일만. 기준 node-outside에 있음 |
| 중복 제거는 파일까지 (bugs-1) | 받음 | 기준 one-mistake |
| 폴백을 알림 (bugs-1) | 받음 | 읽지 못한 보고서는 stderr에 한 줄 |
| 이름의 줄바꿈과 제어 문자 (security-2) | 받음 | 빈칸으로 바꾸고 기준에 넣음 |
| 믿을 수 없는 보고서 파일 (security-2) | 받음 | 보통 파일만, 개수와 크기 제한, DOCTYPE 거절 |
| 보고서 원본이 올라감 (security-2) | 받음 | 읽은 뒤 늘 지움 |
| 종료 코드 확인 (security-2) | 받음 | 기준 reporter-harmless를 더함 |
| 상대 경로와 길이 (security-2) | 받음 | 상대 경로, 300자에서 해시를 붙여 자름 |
| 약한 vitest 기준 (security-2) | 받음 | 실제로 실패하는 테스트의 이름을 확인함 |
| 기준 없는 약속 (security-2) | 받음 | one-mistake, reporter-harmless |
| 숫자를 서명에 남길지 (security-2) | 권한 안을 고름 | 숫자는 남기고 UUID·긴 16진수·시각·임시 경로만 지움. ADR 0064 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| node부터 단계적으로 | keep | 의견 셋이 한 번에 하기로 일치함. JUnit XML 읽기 하나로 셋이 해결됨 |
| 보고서 경로만 공개 계약 | change now | JUnit XML과 변수 이름만 문서에 약속하고 `*.jsonl`은 내부 형식으로 둠 |

