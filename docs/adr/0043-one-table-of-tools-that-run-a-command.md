---
description: Read when you wonder how the guard reads the command behind timeout, xargs or find -exec, which such tools it does not read, or want to add one.
---
# 0043 다른 명령을 실행하는 도구는 표 하나로 읽는다

- 날짜: 2026-12-26
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/guard-behind-tools/` (TASKS.md T-118)

## 맥락

guard는 명령의 첫 낱말로 규칙을 고른다. `env`, `sudo`처럼 앞에 붙는 도구 아홉 개는 벗기고 읽었지만 `timeout`, `xargs`, `find -exec`은 벗기지 않아서, 그냥 쓰면 막는 명령이 그 뒤에서는 지나갔다. 도구의 이름과 옵션을 아는 곳도 세 군데(`WRAPPERS`, `VALUED`, `LAUNCHERS`)로 흩어져 있었다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 표 하나(`RUNNERS`)를 한 코드가 읽음 | 도구를 더할 때 한 줄이면 됨. 규칙은 그냥 쓴 명령과 같음 | 표에 없는 도구는 읽지 못함 |
| 도구마다 읽는 함수 | 도구의 특이한 문법까지 맞춤 | 코드가 도구 수만큼 늘고 옵션 지식이 다시 흩어짐 |
| 어느 낱말이든 막는 명령처럼 보이면 막음 | 도구를 몰라도 됨 | `xargs grep "git push origin main"` 같은 평소 명령이 막힘 |

## 결정

- 표의 한 줄에 그 도구가 값을 받는 옵션, 명령 앞에 오는 자기 낱말의 수, 폴더를 바꾸는 옵션, 명령을 글로 받는 옵션, 읽은 이름이 들어갈 자리를 정하는 옵션을 적는다. 꺼낸 명령에는 이미 있는 규칙을 쓴다.
- 첫째 읽기(`docs/adr/0025-guard-reads-commands-twice.md`)가 벗기는 이름은 전의 아홉 개 그대로다(`FIRST_READING`). 새 도구까지 넣으면 `command -v timeout xargs vercel`이 막힌다. 새 도구는 둘째와 셋째 읽기가 읽는다.
- guard가 모르는 이름은 `"$f"`처럼 다룬다. `xargs rm -rf`는 막고 `xargs sed -i`는 통과한다. `xargs` 뒤의 명령은 적힌 그대로와 모르는 이름을 붙인 꼴 둘 다 판정한다. 한쪽만 보면 `xargs vercel`이나 `xargs rm -rf /tmp/a`를 놓친다.
- `find`의 `{}`는 시작 폴더 안의 무엇으로 보고, 시작 폴더가 여럿이면 규칙이 가장 엄한 것 하나로 판정한다. 폴더마다 판정하면 겹친 `find`에서 시간이 곱으로 늘어 hook의 제한(10초)을 넘기고, 제한을 넘긴 hook은 명령을 막지 않는다.
- `find -exec rm`에는 `find -delete`의 규칙을 쓴다(임시 폴더 밖이면 막음). 같은 일이고, 커밋하지 않은 파일은 되돌릴 길이 없다. `-delete`도 이제 모든 시작 폴더를 본다.
- 도구가 열 개 넘게 겹치면 읽지 않고 막는다. 이 한도는 겹친 수만 정하고 글의 길이는 정하지 않는다: 도구를 3,000번 겹친 글은 바쁜 컴퓨터에서 막기까지 8초쯤 걸렸다.

## 결과

- 이전 세션의 실제 명령 67,963개에서 풀린 것 0개, 새로 막힌 것 0개. 이 도구들이 든 3,014개의 판정 시간은 7%쯤 늘었다.
- 도구를 무작위로 겹친 서로 다른 글 1,200개를 bash와 zsh에서 가짜 `git`으로 돌려 견줬다. 셸이 실제로 부른 main push 1,143개 가운데 전에는 945개를 놓쳤고 이제 놓친 것이 없다. `sudo -D`, `setsid`, `gtimeout`, `find -ok`과 GNU판 도구는 돌려 보지 못했다(글로만 시험).
- ADR 0025의 "여전히 읽지 못하는 것" 가운데 `timeout`, `xargs`, `find -exec`, `caffeinate`, `stdbuf`, `noglob`, `repeat`, `npx -c`, `sudo -D`는 이제 읽는다.
- 여전히 읽지 못하는 것: `npm exec`, `pnpm dlx`, `npx vercel@latest`처럼 버전을 붙인 이름, `parallel`, `watch`, `flock`, `script`, `arch`, `doas`, `sudo -e`(T-172), 줄여 쓴 긴 옵션(`timeout --sig KILL`), `sh -c '… "$1"' _ {}`의 `"$1"`, 도구를 앞에 붙인 `cd`와 `export`가 뒤의 명령에 미치는 것(`builtin cd`).
- `xargs`가 읽을 이름과 프로젝트 폴더에서 시작한 `find`가 찾을 이름은 실행해야 알 수 있어, 거기에 쓰는 `sed -i`나 `echo main | xargs git push origin`은 지나간다. main push는 `.githooks/pre-push`와 GitHub 보호 규칙이, 보호 파일은 CODEOWNERS와 CI가 다시 본다.
