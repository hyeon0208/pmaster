## Review (code) 2026-12-22 20:44 verify-temp-cleanup

Reviewers: 1 (size normal, range 1 from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 1 prove-check는 고쳐지지 않음 (bugs-1) | 받아들임(문서) | 사실임. 드물게 도는 명령이라 코드는 두고 intent와 CHANGELOG에서 뺌 |
| 2 Java·macOS mktemp에는 효과 없음 (bugs-1) | 받아들임(문서) | 한계를 intent와 CHANGELOG에 적음. JVM 옵션을 넘기면 모든 Java 명령의 출력이 달라져 넣지 않음 |
| 3 삭제 실패가 조용히 묻힘 (bugs-1) | 받아들임 | 남은 폴더를 stderr에 알리고 테스트를 둠. 권한을 풀어 다시 지우지는 않음 |
| 4 임시 폴더를 못 만들면 판정 없이 죽음 (bugs-1) | 받아들임 | 도구 문제(INCONCLUSIVE)로 보고하고 테스트를 둠 |
| 5 중단 시 다른 명령이 늦게 죽음 (bugs-1) | 받아들임 | 모두 끝낸 뒤 지움 |
| 6 tests-clean-up이 느리고 좁음 (bugs-1) | 받아들임 | tempDir을 쓰는 짧은 자식 프로세스로 바꿈(파일 전체 92초 → 3초) |
| 7 기록과 주석 (bugs-1) | 받아들임 | 멈춤 줄의 이유를 적고 주석을 나눔 |
| 구조 대안: 실행기 하나로 (bugs-1) | 이번에는 안 함 | 이 버그를 고치는 데 필요하지 않음 |

