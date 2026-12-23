## Review (plan) 2026-12-23 17:22 deps-limit

Reviewers: 2 (size small, range 2-3 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 끊긴 것이 사람에게 안 보임: watch는 모르는 이벤트를 버리고 보고서는 로그를 읽지 않음 (1, 2) | accepted | 코드로 확인. 진행 줄과 아침 보고서의 문제 칸, `deps-runner` |
| 밖에서 끊는 경우의 기준이 없음, npm이 자기 묶음으로 가서 새로 생기는 위험 (1, 2) | accepted | bash가 도우미의 끝나는 방법에 따라 다음 폴더로 가는 것을 직접 재현. `deps-stopped`, 신호로 끝나도 만들던 폴더를 지움 |
| 리더에게 환경 문제를 고치라고 시킴 (1, 2) | accepted | 고정 검사 뒤의 글과 첫 글에 "코드를 고치지 말 것" |
| 폴더 줄이 4000자 자르기에 잘림 (1, 2) | accepted | 자른 뒤에 붙이고 긴 출력으로 시험 |
| 호출처 넷 중 둘만 확인 (1, 2) | accepted | `deps-review`로 검토자 폴더를 더함. 최종 점검은 같은 메서드를 쓰고 따로 시험하지 않음 |
| 실행기의 동기 설치가 다른 자리의 검토와 정지를 막음 (2) | accepted | decide 7, 의견 셋 일치로 비동기 |
| 되풀이되는 멈춤의 비용 (1) | accepted (문서) | decide 8, 의견 셋 일치로 그대로 두고 최악 시간을 적음 |
| 세션 열기의 30분은 Bash 도구의 10분보다 김 (1, 2) | accepted | decide 9, 의견 셋 일치로 8분과 스킬 한 줄. handoff에도 적음 |
| `maxBuffer` 1MB를 넘으면 bash만 죽음 (1) | accepted | 두 곳을 64MB로 |
| 0이 아닌 코드로 끝난 설치의 남은 프로세스 (1) | accepted | `deps-leftover`에 단계 추가 |
| `deps-leftover`의 시간이 가짜 도구의 수명을 넘을 수 있음 (2) | accepted | prove-check 쪽은 세 설치의 합으로 잼 |
| `PMX_DEPS_LIMIT_SEC`는 숫자만 (1) | accepted | 무엇 2 |
| TASKS.md의 파일 목록이 다름, judge 호출 언급 없음 (1, 2) | accepted | 목록을 고치고 judge.md에 timeout과 제한을 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| `worktree-deps`를 node 모듈로 옮기고 bash는 껍데기만 둠 | keep | 셸 스크립트를 다시 쓰는 일이라 바뀌는 줄이 더 많고, 실행기에는 끊긴 폴더 이름만 필요해 한 줄을 읽는 것으로 충분함 |

