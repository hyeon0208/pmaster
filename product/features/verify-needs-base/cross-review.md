## Review (plan) 2026-12-29 23:13 verify-needs-base

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/verify/git.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **계획에서 수정:** `verify`의 기준은 브랜치라고 설명하지만 `prove-check`는 `--base`에 커밋을 받습니다. 각 명령이 받는 값과 유효하지 않은 값의 처리 결과를 명시하고, 정상 기준을 지정한 경우도 검증하세요.
- **계획에서 수정:** 실패한 검사와 기준 부재가 동시에 발생할 때 `NOT VERIFIED`가 우선한다는 결정은 있지만 종료 코드는 없습니다. 기존 실패 코드를 유지한다고 명시하고, 기준 부재의 까닭과 조치도 출력할지 정해 검증하세요.
- **계획에서 수정:** 비밀 값 검사 범위를 “작업의 모든 커밋”으로 정의하고, 리베이스 충돌 해결 커밋과 이어받은 브랜치도 포함하는 테스트를 추가하세요. 기존 증명 파일이 있을 때 `prove-check` 실패 후 그것을 어떻게 처리하는지도 명시해야 오래된 증명을 새 결과로 오인하지 않습니다.

**fresh**

- **사람의 결정 필요:** 이 변경을 하나로 묶을지, 기준 부재 판정과 push 보안 검사로 나눌지 선택해야 합니다. 권장안은 **두 작업으로 분리**하는 것입니다. 실패 원인과 검증 경로가 달라 각각 독립적으로 검토하고 배포하기 쉽습니다.

**structure**

- **계획에서 수정:** push 전 검사 실패가 자동 실행에서 어떤 상태로 기록되고 사용자에게 어떻게 전달되는지 명시하세요. 비밀 값 자체는 출력하지 않고, 탐지와 도구 실행 실패를 구분해야 합니다.
- **사람의 결정 필요:** `gitleaks`가 없으면 push가 필요 없는 작업까지 시작을 막을지, push가 필요한 작업만 막을지 선택해야 합니다. 현재 기준은 전자입니다. 권장안은 **push가 필요한 작업만 사전 차단**하는 것입니다. 필수 도구를 언제 확인하는지도 함께 정해야 합니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 `intent.md`, `acceptance.json`만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `--base`에 줄 값과 틀린 값의 결과 (bugs-1) | accepted | 안내에 브랜치나 커밋이라고 적음. 틀린 값은 이미 종료 코드 2 |
| 실패와 기준 없음이 함께일 때의 종료 코드 (bugs-1) | accepted | 종료 코드 1, 둘 다 보인다고 기준에 적음 |
| 검사 범위, 옛 증명 파일 (bugs-1) | 일부 accepted | 범위는 main 뒤의 모든 커밋. 증명 파일은 종료 코드 2인 다른 경우와 같게 둠 |
| 보류의 기록과 문구 (bugs-1, security-2) | accepted | 있던 보류를 그대로 쓰고, 리더의 커밋에 맞는 문구를 세 언어로 더함 |
| gitleaks가 없을 때 push가 필요한 작업만 막기 (bugs-1) | rejected | 자율 작업은 언제나 push함 |
| `--base HEAD`면 통과시키지 않기 (security-2) | rejected | 커밋 전 판정에서는 기준이 HEAD인 것이 정상. 안내 문구와 성공 기준의 말을 좁힘 |
| "커밋 없음" 예외가 넓음 (security-2) | accepted | 저장소 전체에 커밋이 없을 때만. 스테이징한 파일도 셈 |
| 기준 브랜치를 먼저 안내, Stop hook (security-2) | accepted | 단계와 테스트를 더함 |
| 사람만 바꾸는 파일의 검사를 넓힐지 (security-2) | accepted | 넓히지 않는다고 적음 |
| replace와 grafts를 따로 시험, hook이 꺼진 경우 (security-2) | accepted | 단계에 더함. 겹침을 풀어 만든 커밋도 같은 범위 검사라 따로 두지 않음 |
| `check-docs`의 기준 (security-2) | 범위 밖 | intent에 적음 |
| 어느 쪽 규칙으로 검사하나 (security-2) | accepted | main의 규칙. 다른 의견 셋도 같음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 두 작업으로 나누기 (bugs-1) | keep | 작업 줄이 함께 맡겼고 둘 다 작음. 커밋을 나눔 |

