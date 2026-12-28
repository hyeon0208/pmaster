## Review (code) 2026-12-28 23:48 running-ci-logs

Reviewers: 2 (size small, range default, risky: scripts/lib/auto/ci.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Codex subscription (codex) |  |

### Opinions

#### fresh-2: Codex subscription (codex)

- **오류가 없는 작업 로그의 뒷정리가 그대로 전달됩니다.** [ci.mjs](scripts/lib/auto/ci.mjs:75)에서 `##[error]`가 없으면 전체 로그를 반환합니다. 실패 로그에 해당 마커가 없는 경우 완료 기준의 “뒷정리 글은 없음”을 보장하지 못하고, 길이 제한 때문에 실제 실패 내용이 잘릴 수도 있습니다. 처음부터 이 구조를 택한다면 작업의 단계 경계와 실패한 단계 정보를 이용해 로그를 선택하는 방식을 검토할 만합니다.

- **실패한 첫 명령의 출력은 성공 여부와 무관하게 로그로 취급합니다.** [ci.mjs](scripts/lib/auto/ci.mjs:71)에서 `--log-failed`가 실패하면서 표준 출력에 오류 메시지를 남기면, 작업 로그를 조회하지 않고 그 메시지를 리더에게 전달합니다. `ok`와 출력을 함께 판정하는 대안이 있습니다.

- **테스트가 위 두 경계를 검증하지 않습니다.** [auto-fast.test.mjs](scripts/test/auto-fast.test.mjs:438)의 실패 사례는 첫 명령의 출력을 빈 문자열로만 설정하고, 작업 로그에는 항상 오류 마커가 있습니다. 실패 응답에 출력이 있는 경우와 마커 없이 실패한 로그를 행동 기준으로 검증할 필요가 있습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 변경 내용과 완료 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 첫 명령이 실패하면서 낸 출력을 로그로 봄 (fresh-2) | 거절 | 도는 중인 실제 CI(실행 52317961765)에 물어 확인함: `gh run view --log-failed`는 오류를 표준 오류에 쓰고 표준 출력은 비어 있음. 따로 볼 것이 없음 |
| `##[error]`가 없으면 전체 로그의 끝을 줌 (fresh-2) | 거절 | 실패한 단계가 끝나면 GitHub의 실행기가 이 줄을 씀(실제 실패 로그에서 봄). 없을 때는 로그의 끝이 아무것도 주지 않는 것보다 나음 |
| 실행이 끝난 뒤의 `--log-failed`도 뒷정리 글로 끝나 원인이 빠짐 (bugs-1) | 받음 | 실제 실패 4건에서 확인함. 기준 log-as-before를 사람의 승인으로 바꾸고, 두 로그 모두 마지막 오류 줄까지 자름 |
| "It may give none before the whole run has ended" 문구가 맞지 않음 (bugs-1) | 받음 | 그 문장을 지움. 조회 실패의 까닭을 실행기 로그에 남기는 것은 하지 않음: 리더의 글에 로그가 없다고 나옴 |
| 위 두 경계의 테스트가 없음 (fresh-2) | 거절 | 첫째는 실제로 나오지 않는 모양이고, 둘째는 만일을 위한 값이라 완료 기준이 정하지 않음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 단계 경계와 실패한 단계의 정보로 로그를 고름 | 그대로 | 단계의 시각을 따로 물어 줄마다 견주어야 함. 마지막 오류 줄로 같은 끝부분을 얻음 |

#### bugs-1: Claude sub-agent

2건: ① [중간] 실행 전체가 끝난 뒤 `Verify (scripts/verify)`의 `--log-failed`는 단계 이름이 `UNKNOWN STEP`인 모든 단계를 주어 마지막 6,000자에 원인이 없음(실제 실행 6개로 확인). 제안: 두 출처 모두 마지막 `##[error]` 줄까지 자름 ② [낮음] 로그가 없을 때의 문구가 맞지 않음. 확인한 것: 관련 테스트 24개, 100MB 로그에서 0.3초, 404일 때의 오류 글을 거름
