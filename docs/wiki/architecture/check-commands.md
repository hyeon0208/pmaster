---
description: verify가 검사 명령을 돌리는 법: 제한 시간과 멈춘 명령 끊기, 다시 돌리기, 임시 폴더, 코드의 실패가 아닌 도구 문제
paths:
  - scripts/lib/verify/run.mjs
  - scripts/lib/verify/limited.mjs
---
# 검사 명령 돌리기와 끊기

`scripts/verify`는 기본 검사와 완료 기준을 셸 명령으로 돌린다(`run.mjs`의 `sh`, `runWithRetry`). 검사 하나가 멈춰도 정해진 시간 안에 판정이 나오고, 무엇이 멈췄는지 남아야 한다.

`limited.mjs`(`runLimited`)는 같은 방법으로 끊는 더 작은 도구다. `scripts/prove-check`, Stop hook, `scripts/worktree-deps`, 자율 작업이 쓴다. 다른 점:

- 5분 멈춤을 보지 않는다. 제한 시간, 사람의 정지(`shouldStop`), 출력 64MB에서만 끊는다.
- 끊은 뒤 일찍 돌아오는 것은 적어 둔 프로세스가 모두 끝났을 때만이다. 다른 묶음의 자손도 SIGTERM 뒤의 틈을 받는다.
- 명령이 신호로 죽으면 남은 묶음을 바로 SIGKILL한다.
- `leftoverMs`를 주면, 끝난 명령이 남긴 프로세스가 출력을 잡고 있을 때 그만큼만 기다리고 결과는 그대로 둔다.
- 명령줄(`node limited.mjs <초> <명령>`)로 부르면 끊었을 때 124로 끝난다. 밖에서 신호를 받으면 묶음을 끝내고 같은 신호로 죽는다.

## 언제 끊나

| | 값 | 까닭 |
|---|---|---|
| 기본 검사, 완료 기준 하나, 새 기준의 red 확인 | 40분 (`run.mjs`의 `LIMIT_SEC`) | 느릴 뿐인 명령이 끊기지 않게. 전체 테스트가 개발 컴퓨터에서 22분 39초, 디스크가 바쁘면 36분이었고(2026-12-27), 이 컴퓨터에서 3분인 기준이 CI에서 다른 셋과 함께 돌면 10분을 넘었다 |
| [red 확인](red-check.md)에 쓸 빌드 결과와 `node_modules` 복사 | 10분 (`node_modules`는 폴더마다) | |
| 멈춤 | 5분 동안 묶음의 어느 프로세스도 CPU를 쓰지 않고 출력도 없음 | 실제로 멈춘 것은 CPU가 0%였다 |
| 출력 | 64MB를 넘음. 이것은 실패다 | |

- 멈춤은 시계가 아니라 5초마다 잰 횟수로 센다. 노트북이 잠들었다 깨도 끊지 않는다.
- CPU는 조금이라도 늘면 일하는 것으로 본다. Gradle은 묶음 밖의 daemon에 일을 맡기고 기다린다. Linux는 `/proc`, 그 밖에는 `ps`로 재고, 잴 수 없으면 제한 시간만 쓴다.
- `PMX_VERIFY_LIMIT_SEC`와 `PMX_VERIFY_IDLE_SEC`(테스트용)는 시간을 **줄일 수만** 있다. 끊긴 명령은 통과가 아니므로 줄여서 통과를 만들 수 없다. 0, 글자, 더 큰 값은 무시한다.
- 검사마다 제한을 정하는 설정은 없다.

## 어떻게 끊나

1. 명령을 자기 프로세스 묶음에서 띄운다.
2. 끊기 직전에 `ps`로 묶음과 모든 자손을 적는다. 자식이 없는 끝 프로세스가 멈춘 곳이다.
3. 모두에게 SIGTERM, 2초 뒤 남은 것에 SIGKILL. SIGKILL 뒤 1초 안에 출력이 닫히지 않아도 돌아온다(`limited.mjs`도 같다).

- 보고와 `result.json`에는 끝 프로세스의 번호, 명령, 산 시간, CPU 시간이, 로그에는 전체 목록이 남는다. 명령은 **프로그램 이름과 스크립트 경로만** 적는다. 다른 인자에는 비밀 값이 있을 수 있고 CI가 증거를 올린다.
- 셸이 끝났는데 배경 프로세스가 출력을 잡고 있으면 제한 시간이나 5분 멈춤까지 기다린 뒤 시간 초과다. 출력을 잡지 않은 배경 프로세스는 그대로 둔다: Gradle과 Kotlin daemon은 일부러 남는다.
- 자손을 돌아가는 내내 적어 두지는 않는다. 번호가 다시 쓰이면 남의 프로세스를 끝낼 수 있다.

## 시간 초과의 판정

- INCONCLUSIVE다. 셸이 0으로 끝났어도 통과가 아니다. 멈춘 것만으로는 환경 탓인지 코드의 교착인지 알 수 없다.
- 다시 돌리지 않는다. 다시 돌려 통과해도 "불안정"이라 판정이 같고 기다림만 는다.
- 처음에 실패하고 다시 돌린 것이 시간 초과면 첫 실패가 결과이고, 까닭에 시간 초과를 함께 적는다.
- 새 기준의 red 확인이 시간 초과면 red로 치지 않는다. 멈추는 버그를 재현하는 테스트는 스스로 더 짧은 제한을 두어 실패해야 한다.

## 다시 돌리기와 도구 문제

- 실패하면 한 번 더 돌린다. 그때 통과하면 "불안정"(`flaky`)이고 통과로 치지 않는다.
- 종료 코드 127이거나 출력이 `TOOL_ERRORS`의 꼴이면 도구가 없거나 고장 난 것이다. INCONCLUSIVE로 적고 `scripts/doctor`를 안내한다. verify는 환경을 고치지 않는다.
- 도구를 부르는 코드에 새 오류 글을 만들면 `TOOL_ERRORS`에도 넣는다. 빠지면 환경 문제가 코드의 실패로 나온다.
- 도구가 "없다"는 말은 정말 없을 때(ENOENT)만 한다. gitleaks를 부르는 `secretProblem`(`scripts/lib/cross-review.mjs`)은 다른 오류면 종료 코드와 오류 이름을 말한다. 어느 쪽이든 글은 밖으로 보내지 않는다.

## 임시 폴더

- 명령마다 빈 임시 폴더를 만들어 `TMPDIR`, `TMP`, `TEMP`로 넘기고, 명령이 통과하든 실패하든 끊기든 그 폴더만 지운다. 테스트를 하나씩 고치지 않아도 연결한 프로젝트의 테스트까지 듣는다.
- 지우지 못한 폴더는 이름을 stderr에 알린다. 판정은 바꾸지 않는다. 폴더를 만들지 못하면(디스크가 참) 도구 문제로 적는다.
- 명령이 끝난 뒤에도 사는 배경 프로세스는 그대로 두지만 그 임시 폴더는 없어진다.
- pmaster의 테스트 파일은 verify 없이 돌려도 스스로 치운다. `scripts/test/temp-dir.mjs`를 불러오면 그 프로세스에 전용 임시 폴더가 생기고 끝날 때 통째로 지운다. 지우지 못하면 이름을 알릴 뿐 테스트를 실패시키지 않는다. 임시 폴더를 직접 만드는 테스트 파일과 이것을 불러오지 않는 테스트 파일은 테스트가 막는다.

## 한계

- CPU를 쓰면서 멈춘 명령(무한 반복)은 제한 시간까지 간다. 늦게 실패한 뒤 다시 돌린 것이 그러면 80분 가까이다. 여러 검사가 멈추면 시간이 쌓이고, 자율 작업은 CI를 90분까지만 기다린다. verify 전체의 제한은 없고, 남은 검사를 건너뛰지도 않는다: 건너뛴 결과를 잃는다.
- 남의 서버를 5분 넘게 조용히 기다리는 검사는 끊길 수 있다.
- 스스로 세션을 새로 만들고 부모가 먼저 끝난 프로세스, verify가 SIGKILL로 죽었을 때의 명령과 임시 폴더는 남을 수 있다.
- `TMPDIR`을 읽지 않는 프로그램(macOS의 Java, 틀 없는 `mktemp -d`)이 만든 것은 남는다. JVM 옵션을 넘기면 모든 Java 명령의 출력이 달라져 넣지 않았다. `scripts/prove-check`가 돌린 명령의 임시 파일도 남는다.
- `scripts/pmx-update`는 verify가 INCONCLUSIVE면 늘 "도구가 없거나 고장"이라고 안내한다. 시간 초과였는지는 바로 위에 함께 나오는 verify의 보고에서 본다.

왜 이렇게 했나: [결정](../decisions/verify.md), [시간에 관한 결정](../decisions/check-speed.md). 겪은 일: [배운 점](../lessons/verify.md), [시간에 관해 배운 점](../lessons/check-speed.md).

원본: `product/features/verify-hung-check/`, `product/features/verify-temp-cleanup/`, `product/features/gitleaks-error-reason/`의 기획서와 검토 기록(커밋 4c45bbb2), `product/features/slow-criterion/`, `product/features/suite-time-limit/`, `product/features/cut-with-children/`, `product/features/deps-limit/`, `product/features/test-temp-cleanup/`의 기획서(커밋 f3fddf00)

코드와 견줌: 2026-12-31 (f3fddf005c1c)
