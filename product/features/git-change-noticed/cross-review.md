## Review (plan) 2026-12-29 20:35 git-change-noticed

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/auto/shared-git.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

## bugs

- **계획에서 수정:** 설치 중 다른 단계가 끝날 때 hook 변경을 무시하도록 했지만, 두 단계가 겹친 동안 다른 단계가 hook을 바꾼 경우의 처리 기준이 없습니다. 설치 종료 시점의 복원·알림 규칙과 동시 변경 테스트를 명시해야 합니다.
- **계획에서 수정:** `install-hooks`는 로그에만 기록하지만, 요약의 `.git/hooks` 파일은 알린다고 되어 있습니다. 설치 단계의 예외를 요약과 흐름도에도 반영해야 합니다.
- **계획에서 수정:** 재개 전 비교에 필요한 기준 파일이 없거나 손상된 경우가 불명확합니다. 기존 실행에는 기준 없음이 허용되므로, **기존 실행과 새 실행의 파일 유실을 구별**하고 새 실행의 유실·봉인 불일치는 거절하는 검증을 추가해야 합니다.
- **사람의 결정 필요:** 단계가 끝난 뒤 남은 프로세스의 변경을 사람의 변경으로 받아들이면, 다음 단계 전에 악성 hook이 남을 수 있습니다. 현재처럼 수용하거나, 단계 사이에도 감시·거절할 수 있습니다. **변경을 알리고 재개 전 확인받는 방식**을 권합니다.

## fresh

- **사람의 결정 필요:** 설치가 만든 hook을 매번 되돌리는 대신 설치를 격리된 작업 공간에서 실행하거나, hook 설치를 명시적으로 비활성화하는 대안이 있습니다. 현재 기능은 복원과 재개 상태 관리가 복잡해집니다. 작업 환경을 바꿀 수 있다면 **격리된 작업 공간을 우선 검토**하기를 권합니다.

## structure

- **계획에서 수정:** 주소·설정 기록과 로그에서 비밀번호, 토큰, 쿼리 문자열 등 민감값을 제거하는 기준을 명시해야 합니다. “로그인 없이”만으로는 출력과 보관 범위를 검증하기 어렵습니다.
- **계획에서 수정:** hook 복원 실패 시 어느 단계에서 중단하고 어떤 이름을 보고하는지, 재개 기준 파일을 언제 삭제하는지 테스트에 포함해야 합니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 계획과 인수 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 설치와 다른 단계가 겹칠 때 hook의 처리 (bugs-1) | 받음 | 설치가 끝날 때 함께 되돌리고 내용은 남긴다고 intent에 적음. `core.hooksPath`가 지금 그렇게 함 |
| 요약과 흐름도에 설치의 예외 (bugs-1) | 받음 | 흐름도와 표에 넣음 |
| 처음 값의 파일이 없거나 바뀐 것과 옛 실행의 구별 (bugs-1, security-2) | 받음 | 없거나 다르면 거절하고, 옛 실행은 이 컴퓨터의 봉인 파일로 알아봄. 완료 기준에 넣음 |
| 단계 사이에 바뀐 것을 알리기 (bugs-1, security-2) | 받음, 확인받기는 받지 않음 | 보고서에도 이름을 적음. 도는 동안 사람에게 물을 수 없고, 사람이 바꾼 설정으로 밤을 멈추지 않음 |
| 주소와 설정에서 빼는 값의 기준 (bugs-1) | 받음 | 주소는 로그인과 물음표 뒤를 빼고, 다른 설정은 이름만 보임 |
| hook을 되돌리지 못할 때, 파일을 지우는 때 (bugs-1, security-2) | 받음 | 멈추고 이름을 알린다고 완료 기준에 넣음. 지우는 때는 `home-told`에 있음 |
| 다른 remote의 주소도 거절 (security-2) | 받음 | `gh`는 remote를 모두 보고 저장소를 고름 |
| `.git/hooks`의 보통 파일이 아닌 것과 아주 큰 파일 (security-2) | 받음 | 열지 않음. FIFO 단계를 완료 기준에 넣음 |
| 표시의 완료 기준이 검토자만 봄 (security-2) | 받음 | 설치, 고정 검사, 최종 점검도 넣음 |
| 묻기 전에 거절하는지 단언 (security-2) | 받음 | 완료 기준에 넣음 |
| 설치가 바꾼 git hook을 어디에 알릴지 (security-2) | 추천대로 | 문제 칸 밖의 작업 내역에 한 줄. 앞서 decide의 의견 둘도 보고서에 적자고 했고, 소음은 없음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 설치를 격리된 작업 공간에서 하거나 hook 설치를 끄기 | 그대로 감 | 작업 폴더는 사람의 저장소에 붙어 있어 폴더 구조를 바꾸는 큰 일이고, 설치 말고도 같은 코드가 돎. 운영체제의 격리는 T-166. hook 설치를 끄는 방법은 도구마다 다름 |

