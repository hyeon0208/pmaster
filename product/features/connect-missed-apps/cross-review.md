## Review (code) 2026-12-27 23:52 connect-missed-apps

Reviewers: 2 (size normal, range default, risky: scripts/lib/apps.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Codex subscription (codex) |  |

### Opinions

#### fresh-2: Codex subscription (codex)

1. **[높음] Spring Boot 라이브러리가 앱으로 분류됩니다.** `scripts/lib/install/find-apps.mjs`의 `springApps`는 `backend/`의 빌드 파일에 Spring Boot 이름만 있으면 플러그인 적용이나 시작 클래스가 없어도 앱으로 채택합니다. `backend/`에 라이브러리만 둔 프로젝트는 완료 기준과 달리 질문 없이 서버 앱으로 연결됩니다. 시작 클래스나 실제 플러그인 적용을 앱 판별 근거로 삼고, 이름만 있으면 질문하는 구조를 권합니다.

2. **[높음] workspace 패턴 해석이 npm과 다를 수 있습니다.** `npmFolders`는 `docs-index.mjs`의 `matches`로 npm workspace 멤버십을 직접 판별합니다. npm의 glob·제외 패턴과 의미가 다르면 설치 위치가 잘못되어 CI의 `npm ci`가 실패하거나 앱 의존성이 설치되지 않을 수 있습니다. 문서 경로 매칭을 재사용하기보다 npm workspace 규칙에 맞는 판별을 별도로 두는 편이 안전합니다.

3. **[중간] 테스트가 첫 번째 경계 사례를 놓칩니다.** `scripts/test/app-connect.test.mjs`의 라이브러리 사례는 `server/`만 사용하므로 `backend/`의 별도 fallback을 검증하지 못합니다. 같은 라이브러리를 `backend/`에 둔 경우에도 목록에서 제외되고 `To check`에 나오는지 확인할 필요가 있습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent, acceptance 및 diff만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `backend/`에 라이브러리만 있어도 앱이 됨 (fresh-2의 1, 3) | accepted | 재현함. 빌드에 Spring Boot 플러그인이 적혀 있을 때만 `backend/`를 앱으로 봄. 아니면 물음. 테스트를 더함 |
| workspace 규칙이 npm과 다름 (fresh-2의 2, bugs-1의 3) | accepted | 재현함. Node의 `path.matchesGlob`과 `!` 제외를 씀. 테스트를 더함 |
| 다른 앱 옆의 독립 Android 앱을 묻지 않음 (bugs-1의 1, critical) | accepted | 재현함. Flutter, React Native, Expo, Capacitor, Cordova 앱의 `android/`만 뺌. 테스트를 더함 |
| 답에서 정한 Spring 모듈을 계속 물음 (bugs-1의 2) | accepted | 재현함. 빌드의 맨 위가 아니라 Spring Boot를 쓰는 모듈을 물음. 테스트를 더함 |
| 기록이 이 브랜치와 다름 (bugs-1의 4) | accepted | 옛 브랜치 이야기 두 줄을 지우고 작업 번호를 고침 |
| 옛 Node에 `matchesGlob`이 없어 멈춤 (bugs-1, 2회차) | accepted | 재현함. 그 함수가 없으면 workspace 아래의 앱을 전처럼 모두 멤버로 봄 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|

