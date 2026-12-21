# cut-with-children 결정 질문 (scripts/pmx-auto decide, 2026-12-22)

고른 것과 이유는 progress.md의 decision 줄에 있다. 계획 전체는 `product/features/cut-with-children/intent.md`.

배경: `scripts/prove-check`(새 검사가 실수를 잡는지 세 worktree에서 증명, 각 실행 30분 제한, `spawnSync`)와 자율 작업 실행기의 `runClaude`(리더 3시간·검토자 1시간·decide 4분 제한, 사람이 정지 파일을 두면 5초 안에 끝냄)는 제한 시간에 바로 아래 프로세스에만 SIGTERM을 보낸다. 그것을 무시하는 자식이 있으면 끝나지 않고, 끝나도 손자가 남는다. T-042에서 `scripts/verify`는 "자기 묶음으로 띄우고 묶음과 자손에게 SIGTERM, 2초 뒤 SIGKILL"로 고쳤다. 이번에도 같은 방법을 쓴다.

1. **claude 세션의 SIGTERM 뒤 SIGKILL까지**: (a) 2초(verify와 같음) (b) 10초(추천. `claude`가 대화 기록을 쓰고 `git`이 `index.lock`을 정리할 틈. 정지 뒤 `resume`이 같은 세션을 이어 가므로 기록이 덜 쓰이면 안 됨. 3시간 제한에 비해 10초는 작음) (c) 30초. 검사 증명은 verify처럼 2초.
2. **사람의 정지도 묶음째 끊나**: (a) 예, 제한 시간과 같은 방법(추천. 정지 뒤 리더가 띄운 verify·서버가 남으면 다음 시작에서 같은 worktree를 쓸 때 부딪힘) (b) 지금처럼 `claude`에만 SIGTERM.
3. **검사 증명이 밖에서 끊길 때(Ctrl-C, SIGTERM)**: 자기 묶음으로 띄우면 터미널의 Ctrl-C가 실행에 가지 않는다. (a) 신호를 받으면 돌던 실행을 묶음째 SIGKILL로 끊고 그 임시 worktree를 지운 뒤 128+신호 번호로 끝남(추천. verify와 같음. 지금은 Ctrl-C에도 worktree가 남음) (b) 실행만 끊고 worktree는 그대로 (c) 다루지 않음(한계로 적음).
4. **검사 증명의 무활동 일찍 끊기**: verify는 5분 동안 CPU·출력이 없으면 일찍 끊는다. (a) 증명은 제한 시간(30분)만(추천. 이번 작업은 자식까지 끊는 것. 증명은 한 번 돌리는 도구라 기다림 비용이 작음) (b) verify처럼 5분 무활동도 끊음.
5. **`worktree-deps`(증명의 의존성 설치)**: 제한 시간이 아예 없다. (a) TASKS.md에만 적음(추천. 작업 범위 밖, 멈춘 사례 없음) (b) 이번에 같은 방법으로 제한을 둠.
