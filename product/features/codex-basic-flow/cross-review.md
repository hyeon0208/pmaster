## Review (plan) 2026-12-30 07:50 codex-basic-flow

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/cross-review.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **계획 수정:** hook이 신뢰되지 않으면 조용히 건너뛰는데, 현재 대책은 `AGENTS.md`의 지시뿐입니다. 따라서 “검사를 거친다”와 “검증 없이 끝낼 수 없다”는 성공 기준을 강제할 수 없습니다. 신뢰된 hook을 전제로 보장 범위를 명시하고, 미신뢰 상태에서 무엇을 확인할지 수용 기준에 넣으세요.
- **계획 수정:** hook 입력에 `workdir`가 없는데도 작업 폴더를 따라 판정해야 합니다. 대화 기록에서 해당 도구 호출과 작업 폴더를 어떻게 연결할지, 연결 실패 시 어떻게 막을지 정하고 테스트하세요.
- **계획 수정:** 문서 검사에서 기록을 읽지 못하면 허용하므로 “읽어야 수정 가능”과 모순됩니다. 예외를 설명에 명시하고, 기록 접근 실패를 모델과 사용자에게 어떻게 알릴지 정하세요.
- **계획 수정:** `pmx-update`는 의도에 있지만 설치 수용 단계에는 없습니다. 업데이트 시 기존 사용자 설정과 충돌·병합·보존 기준을 추가하세요. 기존 `hooks.json`을 유지할 때 pmaster 검사가 설치되지 않는 결과도 명시해야 합니다.
- **사람의 결정 필요:** “비밀 값이 있으면 보내지 않는다”는 탐지 범위와 누락 시 행동이 불명확합니다. 선택지는 탐지 실패 시 전송 차단 또는 알려진 패턴만 차단입니다. 코드 외부 전송의 비가역성을 고려해 **판정할 수 없으면 전송하지 않는 방식**을 권합니다.

**fresh**

- **사람의 결정 필요:** 기존 검사를 Codex hook에 연결하는 대신, 명시적인 pmaster 실행 명령 하나가 검사·검증·리뷰를 조정하는 방식도 가능합니다. hook 방식은 사용성이 좋지만 신뢰 설정과 CLI 동작에 의존합니다. 자동 차단이 핵심 요구라면 **hook 방식을 유지**하되, 그 전제와 한계를 승인하는 편을 권합니다.

**structure**

- **계획 수정:** 시험은 특정 CLI 버전과 가짜 서버에서만 수행됐습니다. 지원 버전, 실제 CLI에서 확인할 핵심 흐름, hook 형식 변경 시 실패 처리 기준을 정하세요.
- **계획 수정:** Claude 실패 사유 기록의 위치·수준과 비밀값 제외 기준을 정하세요. 반복 실패 알림과 검사 지연 허용치도 운영상 필요한지 결정해야 합니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

#### security-2: Claude sub-agent

판정: 승인 전에 수정 필요. 보안 8건(새 설정 파일의 보호, MCP 도구, 열어 둔 셸, hook이 죽을 때, Codex 안이라는 표시, 대화 기록과 신뢰 설정, Claude 동의 내용, 답이 지워짐), 목표 1건(결정 기록과 AGENTS.md 표), 테스트 3건, 사람이 정할 것 2건.

| Point (seat) | Decision | Reason |
|---|---|---|
| 신뢰하지 않은 hook (bugs-1, security-2) | 고침 | 성공 기준에 전제를 적고, 흔적이 없으면 verify와 land가 거절하는 기준을 더함 |
| workdir 찾는 법과 실패 (bugs-1, security-2) | 고침 | 호출 번호로 찾고, 못 찾으면 막음 |
| 문서 검사의 예외 (bugs-1) | 고침 | 기준의 설명에 예외와 알리는 곳을 적음 |
| pmx-update와 충돌 (bugs-1) | 고침 | 기준과 "무엇" 7에 더함 |
| 비밀 값을 판정하지 못할 때 (bugs-1) | 고침 | 보내지 않음. 지금 있는 검사도 그렇게 함 |
| 지원 버전과 꼴이 바뀔 때 (bugs-1) | 고침 | 확인한 버전을 적고, 판정하지 못하면 막음 |
| Claude 실패 이유의 자리 (bugs-1) | 고침 | 배정표에 비밀 값을 가린 한 줄 |
| 반복 실패 알림 (bugs-1) | 하지 않음 | 실패할 때마다 기록과 화면에 나오고 Codex가 대신함 |
| 새 설정 파일의 보호 (security-2) | 고침, 다른 방법으로 | 보호 표는 .github/CODEOWNERS와 함께 바뀌어야 하는데 자율 작업은 바꿀 수 없음. guard의 따로 둔 규칙으로 막고 CODEOWNERS는 사람 작업으로 남김 |
| MCP 도구 (security-2) | 고침 | 기준에 더함 |
| 열어 둔 셸 (security-2) | 고침, 다른 방법으로 | tty 없이 연 셸에는 글자를 보낼 수 없는 것을 확인함. 이름 목록 대신 tty를 막음 |
| hook이 죽거나 늦을 때 (security-2) | 고침 | onFailure는 0.163.0에서 듣지 않음을 확인함. 명령이 실패를 종료 코드 2로 바꿈. 시간 초과는 한계로 적음 |
| Codex 안이라는 표시 (security-2) | 고침 | CODEX_THREAD_ID. 샌드박스 밖에서도 있는 것을 확인함 |
| 대화 기록과 신뢰 설정 (security-2) | 고침 | 기준에 더함 |
| Claude 동의 내용, 요금 로그인 (security-2) | 고침 | 기준에 더함 |
| 답이 지워짐 (security-2) | 고침 | 두 방향 모두 기준에 더하고 따로 적음 |
| 결정 기록과 AGENTS.md 표 (security-2) | 고침 | 범위에 넣음 |
| 이름이 맞는 테스트가 없어도 통과 (security-2) | 고침 | 테스트 파일이 여덟 기준마다 테스트가 있는지 스스로 봄 |
| 설정에 적힌 명령으로 시험 (security-2) | 고침 | 테스트가 .codex/hooks.json의 명령을 그대로 실행함. 실제 codex 시험은 있을 때만 돌고 결과를 progress.md에 적음 |
| 사람에게 묻는 방법 (security-2) | 터미널 명령 | 권장과 같음. 요청과 다른 점을 결정에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 명령 하나가 검사와 리뷰를 모두 조정하기 (bugs-1) | keep | 사람이 명령을 부르지 않으면 아무것도 막지 못함. hook은 Claude Code와 같은 검사를 그대로 씀 |

