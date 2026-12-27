# next-start-same-moment 진행 기록

main의 CI가 5cc169d에서 실패한 것을 고친다 (자율 작업의 `MAIN-FIX-1`).

- 2026-12-28 task: T-221
- 2026-12-28 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-28 size: small — 실행기의 한 곳(`Runner.release`)에서 적는 시각만 바뀌고, 데이터·권한·검사·hook은 그대로임
- 2026-12-28 원인: 실행기가 다음 것을 시작한다고 적은 시각(`start.json`의 `at`)이 앞 실행이 끝난 시각(`endedAt`)과 같은 밀리초이면, `pendingStart`가 "시작하는 실행기 없음"으로 읽음. T-214의 테스트 "work handed over between the last look …"가 두 시각을 바로 이어서 만들어 가끔 걸림
- 2026-12-28 재현: 리눅스 컨테이너(node 26)에서 그 테스트만 되풀이하니 25번 가운데 8번, 12번 가운데 2번 같은 단언에서 실패. 이 컴퓨터(macOS)에서는 파일 전체를 3번 돌려 모두 통과
- 2026-12-28 decision: 테스트의 시각을 벌리지 않고 실행기가 적는 시각을 앞 실행의 끝보다 늘 뒤로 함 — 테스트가 맞고 코드가 틀림. 시계가 뒤로 맞춰지면 실제로도 두 번째 실행기가 시작될 수 있음 (by 자율 작업)
- 2026-12-28 decision: `pendingStart`의 비교(같으면 시작하는 것이 아님)는 그대로 둠 — `startNext`가 시작할 것이 없을 때 앞 실행의 끝 시각을 그대로 적어 "없음"을 뜻하게 함 (by 자율 작업)
- 2026-12-28 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-28 approved: acceptance (bug, 1 items) by 자율 작업
