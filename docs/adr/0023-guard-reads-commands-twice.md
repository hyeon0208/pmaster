---
description: Read when you wonder why the guard reads every shell command twice, which grouped or wrapped forms it still cannot read, or want to change how it parses commands.
---
# 0023 guard는 명령을 두 번 읽는다

- 날짜: 2026-12-23
- Status: accepted by hyeonjun
- 기능: `product/features/guard-grouped-commands/` (TASKS.md T-100)

## 맥락

guard는 `;`, `|`, `&`, 줄바꿈에서만 명령을 나누고 첫 낱말로 규칙을 골랐다. 그래서 그냥 쓰면 막는 명령이 `{ …; }`, `( … )`, `if`, `for`, 함수 안에 있거나 `env -S`, `sudo -u 이름` 뒤에 있으면 지나갔다. 묶음을 풀어 읽어야 했지만, 셸 문법을 다 읽지 못하는 코드가 푸는 데 실수하면 지금 막는 것이 풀릴 수 있다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 두 번 읽고 하나라도 막으면 막음 | 묶음을 푸는 데 실수가 있어도 지금 막는 것은 그대로 막음 | 판정이 명령마다 평균 2.5ms에서 4.8ms가 됨 |
| 읽는 방법을 바꾸고 한 번만 읽음 | 빠르고 짧음 | 푸는 데 실수가 있으면 막던 것이 풀림 |
| 풀지 못하는 묶음은 모두 막음 | 놓치는 것이 없음 | 실제 명령의 28%가 묶음을 써서 평소 일이 멈춤 |
| 셸 문법 라이브러리 | 문법을 다 읽음 | 새 의존성을 연결한 프로젝트마다 깔아야 하고 zsh까지 읽는 것은 드묾 |

## 결정

- 첫째 읽기는 전과 똑같다. 둘째 읽기는 묶음을 풀고 `env`, `sudo`, `nice`의 옵션을 읽는다. 어느 쪽이든 막으면 막는다.
- 둘째 읽기를 위한 규칙은 따로 두지 않는다. 풀어낸 명령마다 그냥 쓴 명령과 같은 규칙을 쓴다.
- `( … )` 안의 `cd`는 닫는 괄호까지만 듣고 `{ …; }` 안의 `cd`는 뒤에도 듣는다. 괄호 안에서 바꾼 환경 변수는 뒤에도 바뀐 것으로 본다(더 막는 쪽).
- 같은 안쪽 명령은 한 번만 판정한다. 두 번 읽기가 겹칠 때마다 시간이 곱으로 늘면 hook의 제한 시간을 넘길 수 있고, 제한을 넘긴 hook은 명령을 막지 않는다.

## 결과

- `docs/adr/0021`에 적은 한계 가운데 묶은 명령과 `env -S`는 이제 읽는다. `node -e`와 `pnpm dlx` 같은 실행기, AI가 `codex exec`를 직접 치는 것은 그대로 막지 못한다.
- 그냥 쓰면 막는 명령은 묶음 안에서도 막힌다. 평소에 쓰던 것으로는 `for d in …; do rm -rf "$d"; done`과 `for k in …; do unset $k; done`이 있다. 둘째는 변수에 `CLAUDECODE`가 들 수 있어서다. 이름을 그대로 적으면 통과한다.
- 여전히 읽지 못하는 것: 다른 명령을 대신 실행하는 도구(`timeout`, `xargs`, `find -exec`, `caffeinate`, `stdbuf`, zsh의 `noglob`과 `repeat`, T-117), `$( … )` 안에서 괄호 짝이 맞지 않는 `case` 무늬.
- 스크립트 주석이나 따옴표가 엉킨 글에 `(git push origin main)` 같은 말이 있으면 잘못 막힐 수 있다. 이전 세션의 실제 명령에서는 한 번도 없었다.
