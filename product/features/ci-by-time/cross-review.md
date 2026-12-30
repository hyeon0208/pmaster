## Review (plan) 2026-12-29 07:34 ci-by-time

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/verify/suite-part.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### bugs

- **계획 수정:** `--test-name-pattern` 적용 시 두 파일이 각각 선택된 테스트를 모두 실행하면, 전체 CI에서 패턴을 쓸 때 중복 실행됩니다. 전체 실행과 단일 파일 디버깅을 어떻게 구분할지 정하고, 두 파일 동시 실행·각 파일 단독 실행을 각각 검증 기준에 넣어야 합니다.
- **계획 수정:** 시간표가 비었거나 손상된 경우 평균을 계산할 수 없습니다. 고정 대체 시간과 잘못된 값의 처리 기준을 정해야 합니다. 파일 발견 방식도 기존 `test:scripts`와 같아야 “전과 같은 테스트”를 검증할 수 있습니다.
- **계획 수정:** 시간 결과의 저장 형식·경로와 두 분할 파일의 시간 귀속 방식이 없습니다. 네 결과를 합치는 구체적인 규칙과, 실패한 테스트의 시간 기록 여부를 명시해야 합니다.
- **사람의 결정 필요:** 원본 파일 단독 실행이 절반만 도는 동작은 기존 개발 흐름을 바꿉니다. ① 단독 실행은 전체를 돌리고 CI에서만 분할하거나 ② 계획대로 절반만 돌릴 수 있습니다. **①을 권장합니다.** 기존 명령의 의미를 유지하기 때문입니다.

### fresh

- **사람의 결정 필요:** 파일 내부 분할 없이 시간 기반 파일 배분만 먼저 적용하는 대안이 있습니다. 가장 긴 파일이 여전히 병목일 수 있지만 변경 범위가 작습니다. ① 먼저 배분만 측정하거나 ② 처음부터 파일도 분할할 수 있습니다. **①을 권장합니다.** 측정 결과가 부족하면 분할을 추가할 수 있습니다.

### structure

- **계획 수정:** “고르게”와 “더 빨리”를 판정할 수 있도록 동일 조건의 기존 대비 최장 작업 시간과 허용 기준을 정해야 합니다. 시간표 누락·파싱 실패 시 경고 수준과 기록 위치도 명시해야 합니다.
- **계획 수정:** 분할 파일의 통과 기록을 기존 verify가 어떻게 인정하는지, 누락 시 재실행이 전체 테스트를 보장하는지 검증 기준에 포함해야 합니다. 이는 결과 신뢰 규칙과 직접 연결됩니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 이름을 고르면 두 파일이 같은 테스트를 두 번 돌림 (bugs-1) | accepted | 나누는 것은 `suite-part.mjs`가 돌릴 때만. 그 밖에서는 첫 파일만 돌림 |
| 표가 비었거나 망가졌을 때 (bugs-1) | accepted | 이상한 값은 평균, 아는 값이 없으면 모두 1. 파일 목록은 폴더에서 |
| 시간의 형식과 합치는 규칙 (bugs-1) | accepted | `part-<번호>.times.json`, 실패한 파일도, 나눈 파일은 각각 한 줄 |
| 혼자 돌리면 절반만 돎 (bugs-1) | accepted | 첫 파일은 늘 모두 돌림 |
| 빨라진 정도의 기준 (bugs-1) | rejected | CI에서만 잴 수 있음. 표로 셈한 몫이 고른지는 기준에 넣고, 실제 시간은 T-239에서 견줌 |
| 나눈 파일을 verify가 인정하는 법 (bugs-1) | accepted | `long-file-in-two`의 단계 |
| 빈 파일도 통과로 적힘 (security-2) | accepted | 이름이 파일뿐인 기록은 통과로 치지 않음 |
| `side-by-side.mjs`가 결과를 만드는 파일이 됨 (security-2) | accepted | `MAKES`에 넣음 |
| 둘째 파일의 기록이 없을 때 (security-2) | accepted | 없으면 다시 쓰지 않음. 표시는 따로 두지 않음: 직접 돌린 때도 둘째 파일의 빈 기록이 있음 |
| 신호가 새는 경우 (security-2) | accepted | 읽은 쪽과 verify가 지움 |
| 진짜 표를 보는 기준 (security-2) | accepted | 가장 큰 몫이 평균의 1.3배 이하 |
| 진짜 두 파일의 이름을 모아 봄 (security-2) | rejected | 이름을 모으는 방법을 따로 만들어야 함. 첫 파일이 둘째 파일의 import를 스스로 확인하고, 나누는 법은 같은 코드의 작은 파일로 시험함 |
| 머지 뒤 할 일과 새 기록 (security-2) | accepted | T-239, `docs/adr/0057` |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 파일은 나누지 않고 시간대로 배분만 먼저 (bugs-1) | keep | 가장 긴 파일을 나누는 것까지가 이 작업임 |

## Review (code) 2026-12-31 01:07 ci-by-time

Reviewers: 1 (size tiny, range default)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (every seat is Claude's): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 잰 단위가 다름: job 전체와 테스트 단계 (bugs-1) | accepted | 둘 다 테스트 단계의 시간으로 고침 |
| ADR 0057이 옛 계획과 실패할 수 있는 방법을 안내함 (bugs-1) | rejected | 승인된 기록은 고치지 않음(pmx-run 4). 결정은 그대로이고, 함정은 progress.md와 PR에 적음 |
| 30초의 셈한 법이 없음 (bugs-1) | accepted | 셈한 법과 30~60초의 범위를 적음. 결정은 30초로 듣고 한 것이라고 적고 사람에게 알림 |
