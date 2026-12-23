# deps-limit 결정 질문 (scripts/pmx-auto decide, 2026-12-23)

고른 것과 이유는 progress.md의 decision 줄에 있다. 계획 전체는 `product/features/deps-limit/intent.md`.

배경: `scripts/worktree-deps <worktree>`(bash)는 새 worktree에서 lockfile이 있는 폴더(루트, frontend, templates/*/*, examples/*/frontend)마다 메인 체크아웃의 node_modules를 복사하거나 `npm ci`를 한다. 설치가 멈추면 이것을 기다리는 곳이 모두 선다: 자율 작업 실행기(`scripts/lib/auto/main.mjs` 네 곳: 리더 작업 폴더, 검토자 폴더, 고정 검사, 최종 점검), 새 세션 열기(`scripts/lib/session.mjs`), 업데이트(`scripts/lib/install/update.mjs`), judge. 모두 동기 호출(`spawnSync`)이고, 실패해도 세션 열기만 알린다. `scripts/prove-check`만 자기 제한(30분, 자기 프로세스 묶음으로 띄워 SIGTERM, 2초 뒤 SIGKILL을 묶음과 자손에 보냄, 함수 `runCommand`)이 있다. `spawnSync`의 `timeout`은 bash만 죽이고 npm과 그 자식은 남긴다.

1. **제한을 두는 곳**: (a) `scripts/worktree-deps` 안. 폴더마다 `cp`·`npm ci`를 작은 node 도우미로 띄워 묶음째 끊음(추천. 부르는 곳이 모두 한 번에 풀리고, judge와 손으로 돌리는 경우도 들어감. `prove-check`는 이미 스스로 끊으므로 안쪽 제한을 끄는 인자로 부름: 안 그러면 worktree-deps가 신호로 죽었을 때 자기 묶음의 npm이 남아 T-055의 승인된 기준이 깨짐) (b) 부르는 곳마다(여섯 곳, judge와 손으로 돌리는 경우는 빠짐).
2. **제한 시간**: (a) `worktree-deps` 한 번 전체에 30분, `prove-check`와 같은 값(추천. 남은 시간을 다음 폴더가 이어 씀) (b) 전체 10분(보통 설치는 폴더마다 1분 안쪽. 느린 네트워크의 정상 설치를 끊을 수 있음) (c) 폴더마다 30분(폴더 수만큼 길어짐) (d) (a)에 더해 5분 동안 CPU도 출력도 없으면 끊음(`scripts/verify`의 방법. npm의 네트워크 재시도를 끊을 수 있음).
   실행기에서는 멈추는 설치가 작업 폴더, 검토자 폴더(회차마다 2~3개, 차례로)마다 되풀이될 수 있고 작업의 4시간 제한이 마지막에 막는다.
3. **끊긴 폴더에 남은 반쪽 node_modules**: (a) 지움(추천. `worktree-deps`는 node_modules가 있으면 설치된 것으로 보고 넘어가므로, 남기면 다시 돌려도 0으로 끝나고 verify가 이상한 실패를 냄. 시작할 때 없던 폴더만 지움) (b) 지금의 실패처럼 남김.
4. **끊긴 뒤 부르는 곳**: (a) 지금의 설치 실패처럼 계속 가되 알림: 실행기는 로그와 고정 검사의 남긴 로그에, 세션 열기는 지금의 note로, 업데이트는 같은 note를 새로 냄(추천. node_modules가 없으면 verify가 INCONCLUSIVE "no node_modules … Run npm ci there"로 끝남) (b) 실행기는 그 작업을 바로 보류 (c) 실행기는 실행을 멈춤.
5. **끊는 코드**: 지금 세 벌(`verify/run.mjs`의 `sh`, `auto/claude.mjs`, `prove-check`의 `runCommand`)이고 T-091이 하나로 모을지를 T-077 전에 정하라고 적음. (a) `runCommand`를 새 파일로 옮겨 `prove-check`와 `worktree-deps`가 함께 쓰고, "0으로 끝났는데 남은 프로세스가 출력을 잡음"을 5초 뒤 끊고 결과는 그대로 두는 처리를 둘 다에 넣음(추천. 네 번째 벌이 생기지 않고 T-091의 ①도 풀림. `verify`와 `claude.mjs`는 그대로) (b) 옮기되 그 처리는 `worktree-deps`에만 (c) 셋을 모두 하나로 모음(범위가 커짐).
6. **T-098**(첫 `cp`가 일부만 복사하고 실패한 뒤 다음 `cp`가 성공하면 `node_modules/node_modules`로 0, 같은 줄의 코드): (a) 따로 둠(추천. 사람이 고른 작업이 아니고 자기 테스트가 필요함) (b) 이번에 다음 `cp` 전에 남은 것을 지움(한 줄).

## 기획 검토 뒤의 질문

앞의 여섯은 정해짐: 제한은 `worktree-deps` 안(명령마다 띄우고 전체 30분), 반쪽 폴더는 지움, 부르는 곳은 계속 가되 알림. 검토자 둘이 아래를 찾음.

7. **실행기에서 설치를 기다리는 방법**: 지금은 동기(`spawnSync`)라 설치 동안 실행기 전체가 멈춘다. 검토자 자리들은 동시에 시작하지만(`reviewCommit`의 `Promise.all`) 자리마다의 설치가 동기라, 뒤 자리의 설치가 앞 자리 검토의 시간을 잡아먹는다. 검토자가 줄인 값으로 재현: 검토는 제시간에 끝났는데 60분 제한에 걸린 것으로 버려짐(뒤 두 자리가 30분씩 멈추면). 정지도 자리 수×30분까지 늦어진다. (a) 동기로 두고 문서에 한계를 적음(가장 작음) (b) 리더·검토자·최종 점검 폴더의 설치만 비동기로 기다리고 사람의 정지에도 끊음, 고정 검사는 verify처럼 동기로 둠(추천. `runCommand`가 이미 비동기라 20줄 안쪽이고, 자리마다의 설치가 함께 돌아 멈춰도 회차마다 30분 한 번).
8. **같은 실행에서 멈춤이 되풀이될 때**: 최악은 회차마다 설치 30분 + 고정 검사의 설치 30분(7(b)일 때)이고, 리더의 시간 제한(4시간)에는 작업 폴더 설치가 들어가지 않는다. (a) 그대로 두고 최악 시간을 문서에 적음(추천. 실제로 멈춘 사례가 아직 없음) (b) 한 번 끊기면 그 실행의 남은 설치는 10분으로 낮춤 (c) 두 번 끊기면 실행 정지.
9. **`pmx-session open`의 30분**: 에이전트가 Claude Code의 Bash 도구로 부르며 이 도구는 기본 2분, 최대 10분이라 30분 전에 끊긴다. 그러면 worktree만 남고 handoff가 없으며, 다시 열면 "already exists"로 거절된다(지금도 느린 설치면 같음). (a) 세션만 제한을 8분으로 낮추고(`PMX_DEPS_LIMIT_SEC`) `pmx-run` 스킬에 timeout 600000을 적음(추천. 끊겨도 세션은 열리고 새 세션이 `worktree-deps`를 다시 돌릴 수 있음) (b) 30분으로 두고 스킬에 배경 실행을 적음 (c) 그대로 두고 한계로 적음.
