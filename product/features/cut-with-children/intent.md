# 제한 시간에 자식까지 끊는 검사 증명과 claude 실행 (cut-with-children) intent

- 상태: 자율 작업이 정함 (2026-12-22, 사람 검토 없음)
- 계기: TASKS.md T-048. T-042에서 `scripts/verify`의 `sh`는 고쳤지만, 같은 약점(제한 시간에 바로 아래 프로세스에만 SIGTERM)이 `scripts/lib/prove-check.mjs`와 `scripts/lib/auto/claude.mjs`에 남음.
- 인터뷰 생략: 정책은 PRODUCT.md에 없음(개발 도구 내부 동작). 누가·왜·성공 기준은 TASKS.md T-048과 T-042 기록으로 말할 수 있어 인터뷰 생략.

## 한 장 요약

- 무엇·누구: 검사 증명(`scripts/prove-check`, 자기 교정 SC11)을 돌리는 에이전트와 밤새 도는 자율 작업 실행기가, 실행한 명령이나 `claude` 세션이 멈춰도 정한 시간 안에 다음으로 넘어가고 남은 프로세스가 없다.
- 성공 기준: ① 제한 시간이 지나면 SIGTERM을 무시하는 자식이 있어도 곧 끝나고 자식·손자(따로 묶음을 만든 자손 포함)가 남지 않는다 ② 끊긴 검사 증명은 종료 코드와 관계없이 "끝나지 않음"이며 증명이 아니다 ③ 사람이 자율 작업을 멈춰도(정지 파일) 같다 ④ 검사 증명이 밖에서 끊겨도 돌던 실행과 임시 worktree가 남지 않는다 ⑤ 정상으로 끝난 `claude`가 출력을 잡은 배경 프로세스를 남겨도 실행기가 서 있지 않는다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| 끊는 방법 | 명령을 자기 프로세스 묶음(새 session)으로 띄우고, 끊을 때 그 묶음과 자손 목록을 한 번 찍어 SIGTERM, 잠시 뒤 같은 목록과 묶음에 SIGKILL | T-042의 `sh`와 같은 방법(`run.mjs`의 `groupOf`·`signalAll`을 함께 씀). 부모가 먼저 죽으면 ppid로 못 찾는 자손(리더의 verify가 띄운 검사)도 찍어 둔 목록으로 끊음 |
| 출력을 잡은 손자 | SIGKILL 뒤에도 출력이 닫히지 않으면 기다리지 않고 돌아옴 | 출력 파이프를 잡은 프로세스 하나 때문에 `close`가 오지 않을 수 있음 |
| 끊긴 증명의 판정 | 끊겼으면 종료 코드를 보기 전에 "끝나지 않음"(NOT PROVEN) | 지금은 SIGTERM에 0이 아닌 코드로 끝난 실행을 "검사가 잡음"으로 셈(3번 경우가 거짓 ok) |
| 끊긴 claude의 결과 | 제한 시간·정지로 끊기면 result 줄을 이미 받았어도 성공이 아님(`ok: false`, `cut`) | 끊긴 세션은 끝을 내지 못함 |
| 정상으로 끝난 claude의 배경 프로세스 | `claude`가 끝나고(`exit`) 5초 안에 출력이 닫히지 않으면 묶음째 끊고(`cut: "leftover"`) 결과는 그대로 판정 | 지금은 출력을 잡은 서버 하나 때문에 3시간 제한까지 서 있음. 출력을 잡지 않은 배경 프로세스는 그대로 (선택지: 끊기 / 한계로 적기) |
| 증명의 한 경우가 끊기면 | 남은 경우는 돌리지 않고 NOT PROVEN, proof에 "not run" | 결과가 이미 정해짐. 최악 90분이 30분으로 (선택지: 멈추기 / 셋 다 돌리기) |
| 증명의 셸 | 지금처럼 `bash -c`, 무활동 일찍 끊기 없음 | 바꾸는 것은 끊는 방법만. `sh`로 바꾸면 bash 문법을 쓰는 `--run`이 깨짐 |
| SIGTERM 뒤 SIGKILL까지 | claude 세션 10초, 검사 증명 2초 | 정지 뒤 `resume`이 이어 갈 대화 기록과 git의 `index.lock` 정리 틈. 3시간 제한에 비해 작음. 증명은 verify와 같게 (선택지: 2·10·30초) |
| 정지 경로 | 사람의 정지도 묶음째 끊음 | 정지 뒤 남은 verify·서버가 다음 시작에서 같은 worktree·포트와 부딪힘 (선택지: 묶음째 / claude만) |
| 증명이 밖에서 끊길 때 | SIGINT·SIGTERM·SIGHUP에 돌던 실행을 묶음째 SIGKILL, 자기가 만든 그 worktree를 `git worktree remove --force`와 `prune`으로 지우고 128+신호 번호로 끝남 | 묶음을 따로 두면 Ctrl-C가 실행에 가지 않음. verify와 같음. 지금은 Ctrl-C에 worktree가 남음. proof 파일은 쓰지 않음(있던 것은 그대로) (선택지: 끊고 지움 / 끊기만 / 한계로 적음) |

## 무엇

1. `scripts/lib/verify/run.mjs`: `groupOf`(묶음과 자손 목록)와 `signalAll`(묶음과 목록에 신호)을 내보낸다. `sh`의 동작은 바꾸지 않는다.
2. `scripts/lib/prove-check.mjs`: 세 경우의 `--run`을 `bash -c`로, 자기 묶음으로 띄운다. `proveCheck`가 비동기(`async`)가 되어 CLI와 기존 테스트의 호출에 `await`가 붙는다(테스트 수는 그대로). SIGKILL 뒤 1초 안에 출력이 닫히지 않으면 기다리지 않는다. 한 경우가 끊기면 남은 경우는 돌리지 않고 proof.md·proof.json·출력에 "not run"으로 남긴다. 제한 시간(30분)이 지나면 묶음째 끊고 "the run did not finish (timed out …)"으로 적는다. 끊긴 실행은 종료 코드가 무엇이든 ok가 아니다. 신호로 죽은 실행은 지금처럼 "signal …". 출력 64MB 한도도 지금처럼 끝나지 않음으로 본다. 테스트는 환경 변수 `PMX_PROVE_LIMIT_SEC`로 제한을 줄일 수만 있다(0·글자·더 큰 값은 무시).
3. `scripts/lib/auto/claude.mjs`의 `runClaude`: `claude`를 자기 묶음으로 띄우고, 제한 시간(`timeoutMs`)이나 사람의 정지(`shouldStop`)에 묶음째 끊는다(SIGTERM, 10초 뒤 SIGKILL). SIGKILL 뒤 1초 안에 출력이 닫히지 않아도 돌아온다. 결과에 끊긴 까닭(`cut: "timeout" | "stopped" | "leftover"`)을 더하고, 제한 시간·정지로 끊겼으면 `ok`는 false다. `claude`가 스스로 끝났는데 5초 안에 출력이 닫히지 않으면(출력을 잡은 배경 프로세스) 묶음째 끊고 결과는 받은 그대로 판정한다. pid가 없으면(실행 실패) 신호를 보내지 않는다. 테스트가 기다림을 줄이도록 `graceMs`·`pollMs` 옵션을 받는다(실행기는 넘기지 않음). 실행기는 끊긴 까닭을 리더 세션의 로그(`leader-cut`)에 남긴다.
4. 검토자 세션(`review.mjs`)과 decide 의견(`main.mjs`)도 `runClaude`를 쓰므로 함께 바뀐다.

## 왜

멈춘 자식 하나가 밤 자율 작업 한 작업의 3시간 제한을 넘겨도 실행기가 그 `claude`를 끝내지 못하면 남은 작업이 모두 서 있다. 검사 증명은 30분 제한에서 SIGTERM을 무시하는 자식이 있으면 끝없이 기다리고, 끊었을 때도 손자(테스트 실행기, 서버)가 남는다.

## 범위 밖

- 정상으로 끝난 `claude` 세션이 남긴, 출력을 잡지 않은 배경 프로세스: 지금처럼 건드리지 않는다.
- 끊긴 뒤 worktree에 남을 수 있는 git `index.lock` 정리.
- `prove-check`의 `worktree-deps`(의존성 설치) 제한 시간: 지금도 없음. 네트워크에서 멈추면 증명 전체가 묶임. TASKS.md T-055에만 적음.
- 검사 증명의 무활동 일찍 끊기(verify의 5분): 30분 제한만 씀.
- 컴퓨터 알림(`notify.mjs`, 20초 제한의 `osascript`): 자식을 띄우지 않으므로 그대로.
- 스스로 새 session을 만들고 부모가 먼저 죽은 뒤 생긴 손자(찍은 목록에 없고 묶음도 다름), 실행기·증명이 SIGKILL로 죽은 경우: 남을 수 있다(T-042와 같은 한계).

## 용어

- 묶음째 끊기: 명령을 자기 프로세스 묶음으로 띄우고, 끊을 때 그 묶음과 모든 자손에게 신호를 보내는 것.

## 결정

- 한 장 요약의 표와 같다. decide(`questions.md`)의 의견 셋이 모두 추천안과 같았고, 기록은 progress.md의 decision 줄.
- `docs/topics/autonomous-work.md`의 "5초 안에 세션을 끝냄"은 "5초 안에 알아채고 묶음째 끊음(SIGKILL까지 10초 더)"으로 고친다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- `PMX_PROVE_LIMIT_SEC`는 줄이기만 됨 (추정): `PMX_VERIFY_LIMIT_SEC`와 같은 규칙. 끊긴 실행은 증명이 되지 않으므로 줄여도 검사가 약해지지 않음
- 실행기 자신이 밖에서 끊기는 경우는 다루지 않음 (추정): 실행기는 hook이 이미 따로 묶음으로 띄워(`detached`) 터미널 신호가 오지 않고, 지금도 실행기가 죽으면 `claude`는 남음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음
