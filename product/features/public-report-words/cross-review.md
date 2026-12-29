## Review (plan) 2026-12-29 11:16 public-report-words

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **fix in the plan:** 공개 이슈에서 지울 대상은 표에선 알려진 전체 경로지만, 성공 기준은 모든 “폴더 이름”이다. 홈 경로를 `~`로 바꾸는 범위 밖 항목도 이 기준과 충돌한다. 전체 경로·독립된 폴더명·`~` 표기 각각의 처리 범위를 명시하고 제목과 본문에서 검증해야 한다.
- **fix in the plan:** 열린 치명적 지적과 치명적·비치명적 지적이 함께 있는 경우가 빠졌다. 하나라도 해결 여부를 알 수 없으면 가려지는지, 닫힌 치명적 지적만 있을 때 공개되는지 각각 검증해야 한다.
- **needs the person's decision:** 머지 요청 제한 시간 후 조회가 계속 열림이거나 실패하면 언제 어떤 상태로 끝낼지 없다. 선택지는 횟수·간격을 정해 **결과 미확인으로 보류**하거나 확정까지 재조회하는 것이다. 무한 대기를 피하는 전자를 권장한다. 이후 실제 머지된 작업을 재실행할 때 중복 처리하지 않는 기준도 필요하다.
- **fix in the plan:** 정지까지의 최대 시간과 제한 시간 판정을 검증 가능하게 해야 한다. 재조회 여러 번도 각각 제한 시간이 적용되므로 “한 번의 제한 시간 뒤”라는 약속과 충돌할 수 있다. 정지 확인 시점과 테스트의 시간 상한을 명시한다.

**fresh**

- **needs the person's decision:** 공개 보고서에서 리더가 자유롭게 쓴 내용을 빼고, 상태와 고정된 문구만 게시하는 대안이 있다. 표현력과 진단 정보는 줄지만 경로·보안 내용의 누출면도 줄어든다. 현재 보고서의 정보가 필요한지 먼저 판단하고, 필요성이 확인되지 않으면 고정 문구 방식을 권장한다.

**structure**

- **fix in the plan:** 원문 로그에 URL 로그인 외 토큰이나 민감 정보가 들어갈 가능성과 보관 범위가 정해지지 않았다. 로그에서 제거할 자격 증명의 범위와 로그 수준, 제한 시간·결과 미확인 시 남길 구조화된 사건을 명시해야 한다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 계획과 수용 기준만 검토함.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 지울 폴더 이름의 범위와 `~` 꼴 (bugs-1, security-2) | accepted | `~`와 `-Users-…` 꼴, 막힌 호출의 경로도 지움. 경로 없이 이름만 적은 글은 범위 밖이라고 적음 |
| 열린 것과 닫힌 치명적 지적, 치명적이 아닌 지적이 섞인 경우 (bugs-1) | accepted | 테스트에 경우마다 넣음 |
| 다시 물어도 머지를 모를 때 (bugs-1, security-2) | accepted | 다섯 번까지 묻고 "답이 없음"으로 보류. 더 늦은 머지는 이른 머지로 다뤄져 두 번 머지되지 않음 |
| 정지까지의 상한 (bugs-1, security-2) | accepted | "부름 하나"라는 말을 고치고, 머지의 부름 사이마다 정지를 봄. `readCi`는 첫 답이 없으면 둘째를 묻지 않음. 테스트가 시간을 잼 |
| 로그에 남는 비밀 값의 범위 (bugs-1) | rejected | 주소에 든 로그인은 전부터 뺌. `gh`는 토큰을 말하지 않고, 로그는 이 컴퓨터의 최근 10번 실행에만 있음 |
| SIGTERM을 무시하는 `gh` (security-2) | accepted | SIGKILL로 끊음. 테스트의 가짜 `gh`도 SIGTERM을 무시함 |
| 끊긴 `gh`의 까닭이 비어 있음 (security-2) | accepted | "답이 없음"을 까닭으로 적음 |
| 맞는 테스트가 없어도 `verify` 명령이 통과함 (security-2) | rejected | 첫 커밋에서 실패를 확인하고, 뒤에 테스트가 줄면 테스트 수 비교가 막음 |
| 끊긴 이슈 만들기가 되풀이됨 (security-2) | accepted | 실행 번호의 표시로 먼저 찾음 |
| 검토 전에 올린 PR 글 (security-2) | accepted | 지적을 듣기 전에 쓴 글이라 고치지 않고 intent의 범위 밖에 적음 |
| 치명적이 아닌 보안 지적이면 늘 가릴지 (security-2) | accepted | decide의 의견 셋도 같음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 공개 보고서에 고정된 문구만 싣기 (bugs-1) | keep | 사람이 아침에 GitHub에서 무엇이 바뀌었는지 읽는 자리라 요약과 정한 것이 필요함 |

