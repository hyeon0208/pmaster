## Review (plan) 2026-12-29 11:29 actions-through-service

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: 권한 확인을 건너뛰지 못하게 하는 검사 규칙)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획에서 수정:** `server/db` 직접 가져오기 실패 시 액션에는 서비스를, 나머지에는 레포지토리를 안내한다고 intent에 적혀 있습니다. 하지만 `ats-database`는 모든 실패 글에 레포지토리를 요구합니다. 액션의 기대 메시지를 서비스로 통일하고 테스트에 명시하세요.
- **계획에서 수정:** `server/auth` 안의 액션과 서비스는 DB에 접근할 수 없지만, `ats-actions`는 `server/auth` 가져오기를 허용합니다. `server/auth` 안의 액션·서비스 파일을 가져올 때 역할 규칙이 우선하는지 명시하고 교차 사례를 추가하세요.
- **계획에서 수정:** 검사 우회 범위가 불명확합니다. 별칭·상대 경로와 `require()` 등 계획에서 지원할 가져오기 형태를 정하고, 검사하지 못하는 형태는 문서에 적으세요.

**새 출발 관점**

- **사람의 결정 필요:** 범위를 ① 액션의 DB 직접 접근만 차단하거나 ② 현재 계획처럼 모든 서버 파일의 DB 접근과 액션의 서버 의존성까지 제한할 수 있습니다. **②를 권장합니다.** 같은 우회 경로를 일관되게 막지만, 기존 코드의 파일 이동이 더 많이 필요합니다.

**구조 관점**

- **사람의 결정 필요:** `server/auth` 전체를 예외로 둘지, 인증 설정에 필요한 파일만 예외로 둘지 선택해야 합니다. **인증 설정에 필요한 파일만 허용하는 쪽을 권장합니다.** 폴더 전체 예외는 이후 경계 축소가 어려워질 수 있습니다. 따라서 이 예외를 되돌리기 어려운 결정이 없다고 단정하기보다 결정 기록에 남기는 편이 좋습니다.
- 로그·알림·성능 측면에서 중요한 문제는 발견하지 못했습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance criteria.

#### security-2: Claude sub-agent

계획에서 고칠 것 6개, 사람이 정할 것 없음. 임시 규칙을 메모리에서 돌려 문제가 실제로 있고 새 라이브러리 없이 막히는 것을 확인함. 지적은 아래 표에 있음.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 실패 글의 기준이 intent와 다름 (bugs-1, security-2) | 받음 | 액션에는 서비스, 나머지에는 레포지토리와 서비스를 말하게 함 |
| `server/auth` 안의 액션·서비스를 가져올 때 역할 규칙이 우선하는지 (bugs-1) | 받음 | 그 파일들은 어디에 있든 `server/db`를 가져오지 못함. 액션이 그것을 가져오는 것은 통과함. 시험에 넣음 |
| 지원할 가져오기 형태 (bugs-1) | 받음 | 지금 시험의 네 가지(가져오기, 타입, 다시 내보내기, `import()`)를 씀. `require()`도 막히는 것을 security-2가 확인함 |
| `server/auth` 예외를 설정 파일로 좁히기 (bugs-1) | 받지 않음 | 인증 라이브러리가 정해지지 않아 파일 이름을 모름. 결정 기록에 남김 |
| 실패 글을 따라 하면 다시 실패함 (security-2) | 받음 | "질의는 레포지토리에 두고 그 기능의 서비스로 부르라"로 바꿈 |
| 남는 길이 문서 기준에 덜 적힘 (security-2) | 받음 | 문서 기준을 넓힘 |
| 액션의 자료 파일 (security-2) | 받음 | `route.ts`와 같게 막고 기준에 넣음 |
| `TASKS.md`의 `files`와 `verify`가 좁음 (security-2) | 받음 | 고침 |
| 승인 방법이 없음 (security-2) | 받음 | PR에 적는다고 intent에 넣음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 액션의 데이터베이스 접근만 막기 (bugs-1) | 그대로 감 | 다른 파일을 거치는 길이 남음. 검토자도 지금 계획을 권함 |

