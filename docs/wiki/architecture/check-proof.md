---
description: 새 검사가 실수를 정말 잡는지 증명하는 scripts/prove-check와, 새 작업 폴더에 의존성을 넣는 scripts/worktree-deps가 하는 일과 끊는 법
paths:
  - scripts/lib/prove-check.mjs
  - scripts/worktree-deps
---
# 검사 증명과 의존성 설치

## 검사 증명 (`scripts/prove-check`)

반복된 실수를 막는 새 검사는 실제로 그 실수를 잡을 때만 넣는다. 저장소 밖의 깨끗한 worktree 셋에서 차례로 돌려 본다. 모두 merge-base에서 시작한다. 고침은 작업 중간에 들어오므로 HEAD는 자기 검사부터 실패할 수 있다.

| 경우 | 넣는 것 | 맞는 결과 | 아니면 |
|---|---|---|---|
| 1 | 검사 | 통과 | 지금 코드가 이미 걸림: 제안만 한다 |
| 2 | 재현 | 통과 | 재현이 다른 까닭으로 깨짐: 재현을 다시 쓴다 |
| 3 | 검사와 재현 | **실패** | 검사가 재현을 잡지 못함 |

2와 3은 검사만 다르므로 3의 실패는 검사가 잡은 것이다. 이 말은 **의존성 설치가 세 경우에서 똑같이 끝났을 때만** 맞다.

- 종료 코드: 증명됨 0, 아님 1, 쓰는 법이 틀렸거나 기준이 없음 2.
- 결과는 `proof.md`와 `proof.json`에 남는다. 돌지 않은 경우는 `not run`이다.
- 명령은 `bash -c`로 돈다. `sh`로 바꾸면 bash 문법을 쓰는 명령이 깨진다.

### 끊기

- 설치와 실행에 저마다 30분이다(`proveLimitSec`). `PMX_PROVE_LIMIT_SEC`는 줄이기만 한다. verify와 달리 5분 멈춤으로 일찍 끊지는 않는다.
- 끊겼거나 신호로 죽은 실행은 **종료 코드가 무엇이든 증명이 아니다.** SIGTERM에 0이 아닌 코드로 끝난 것을 "검사가 잡음"으로 세면 안 된다.
- 끊기거나 신호로 죽은 설치는 출력의 끝 20줄이 그 경우의 `output`에 남는다. 어느 폴더에서 멈췄는지 보인다.
- 한 경우가 끊기면 남은 경우는 돌리지 않는다. 결과가 이미 정해졌다. 신호로 죽은 **실행**은 남은 경우를 계속 돌리지만, 신호로 죽은 **설치**는 끊긴 것과 같이 본다. 다시 설치하는 값이 크다.
- 밖에서 멈추면(SIGHUP, SIGINT, SIGTERM) 돌던 것을 묶음째 끝내고, 자기 worktree를 지우고, 증명을 쓰지 않고(전에 있던 증명 파일은 그대로 남는다), 128+신호 번호로 끝난다. 실행이 자기 묶음에 있어 Ctrl-C가 닿지 않으므로 직접 해야 한다.

### 설치가 실패했을 때

`scripts/worktree-deps`가 실패한 폴더마다 내는 줄을 stdout에서만 읽는다. npm의 stderr가 줄 가운데에 섞일 수 있다.

- 실패한 폴더와 거기 `node_modules`가 남았는지를 1번 경우와 견준다. 다르면 검사 명령과 남은 경우를 돌리지 않고 증명되지 않음이다. 이름 없는 실패(`?`)는 한 번만 있어도 그렇다.
- 세 경우에서 똑같이 실패하는 상관없는 폴더는 막지 않는다. 이름은 출력과 증명에 나온다.
- 까닭은 설치 것을 먼저 낸다. 1번 경우의 "제안만 한다"가 먼저 나오면 좋은 검사를 버리게 된다.
- 설치 출력은 끝의 120줄을 남긴다(`installOutput`). `npm ci`는 원인 뒤에 사용법을 100줄쯤 낸다. `installFailed` 칸은 설치가 끝난 경우에만 있다.
- 할 일은 `.claude/skills/pmx-correct/SKILL.md` 4절에 있다: 다시 돌리고, 또 실패하면 패치가 설치를 깨는 것이다.

## 의존성 넣기 (`scripts/worktree-deps <worktree>`)

`package-lock.json`이 있고 `node_modules`가 없는 폴더(저장소, `frontend`, 앱 목록의 앱, `templates/*/*`, `examples/*/frontend`)마다, 메인 체크아웃의 lockfile이 같고 거기 `node_modules`가 있으면 복사하고 아니면 `npm ci`를 한다. 링크가 아니라 진짜 복사다. Next.js가 프로젝트 밖을 가리키는 `node_modules`를 거절한다.

부르는 곳: 자율 작업의 실행기, 세션 열기(`scripts/lib/session.mjs`), 업데이트(`scripts/lib/install/update.mjs`), judge, `scripts/prove-check`, 사람. 그래서 제한은 부르는 곳이 아니라 이 스크립트 안에 있다.

- 모두 합쳐 30분이다. 남은 시간을 다음 폴더가 이어 쓴다. 넘으면 그 `cp`나 `npm ci`를 자손까지 묶음째 끊는다(`scripts/lib/verify/limited.mjs`, [검사 명령](check-commands.md)).
- `PMX_DEPS_LIMIT_SEC`는 줄이기만 한다. 세션 열기는 8분, judge는 9분을 쓴다. Claude Code의 Bash 도구가 10분에 끊는다.
- 끊기거나 밖에서 멈추면 반쪽 `node_modules`를 지운다. 남기면 다음 실행이 설치된 것으로 본다.
- 끊긴 폴더와 시작하지 못한 폴더를 한 줄씩 말하고 1로 끝난다: `worktree-deps: <폴더> install cut at the <초>s limit, no node_modules`. 끊기지 않은 실패는 `install failed`다. 줄을 바꾸고 내므로 npm이 줄 가운데서 끝나도 읽힌다. `prove-check`와 실행기가 이 줄을 읽으니 꼴을 바꾸면 함께 바꾼다.
- 복사는 `cp`를 세 가지 방법으로 차례로 해 본다. 실패한 `cp`가 남긴 것은 바로 지운다. 남기면 다음 `cp`가 그 안에 복사하고(`node_modules/node_modules`) 0으로 끝난다. 지우지 못하면 다음 `cp`를 하지 않고 실패다.
- `npm ci`가 스스로 실패하고 남긴 것은 지우지 않고 이름만 말한다. 늘 실패하는 postinstall도 폴더를 남긴다.
- 명령이 끝났는데 남은 프로세스가 출력을 잡고 있으면 5초 뒤 그것만 끊고 결과는 그대로 본다. `prove-check`도 설치에만 이렇게 하고 `--run`에는 하지 않는다. 검사 명령에 하면 증명이 아닌 실행이 통과로 바뀐다.
- `prove-check`만 `--no-limit`으로 부른다. 스크립트를 스스로 묶음째 끊는데, 안에서 또 묶음을 만들면 스크립트가 죽었을 때 npm이 남는다.

설치가 끊겨도 실행기, 세션 열기, 업데이트는 계속 가고 알린다(`prove-check`는 위처럼 증명되지 않음으로 끝난다). `node_modules`가 없으면 verify가 통과하지 못하므로 안전한 쪽으로 실패한다. 세션 열기는 `handoff.md`에도 먼저 다시 돌리라고 적는다. 자율 작업이 하는 일은 [세션과 작업 폴더](autonomous-sessions.md)에 있다.

## 한계

- 세 경우 모두에서 똑같이 실패하는 폴더의 도구를 검사가 쓰면, 도구가 없어 난 실패를 가리지 못할 수 있다. 설치 실패를 모두 막으면 상관없는 폴더가 늘 실패하는 프로젝트는 아무것도 증명하지 못한다. 증명에 폴더 이름과 설치 출력이 있으므로 읽는 사람이 본다.
- 실패한 설치가 남긴 `node_modules`는 있는지만 견주고 안의 내용은 견주지 않는다.
- 0으로 끝났지만 온전하지 않은 설치와, 메인 체크아웃의 `node_modules`가 이미 깨진 것은 알지 못한다.
- 세 경우가 모두 느리기만 하면 3시간 가까이 걸릴 수 있다.
- `git worktree add`와 `git apply`에는 제한이 없다. 네트워크를 쓰지 않는다.
- 이 스크립트들이 SIGKILL로 죽으면 npm이나 worktree가 남을 수 있다.
- 설치를 끊는 것은 가짜 npm으로만 확인했다.

왜 이렇게 했나: [결정](../decisions/check-speed.md). 겪은 일: [배운 점](../lessons/check-speed.md).

원본: `product/features/cut-with-children/`, `product/features/prove-deps-limit/`, `product/features/prove-install-failed/`, `product/features/deps-limit/`, `product/features/half-copied-deps/`의 기획서와 검토 기록(커밋 f3fddf00)

코드와 견줌: 2026-12-31 (f3fddf005c1c)
