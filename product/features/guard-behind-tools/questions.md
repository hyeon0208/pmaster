# guard-behind-tools 결정할 질문 (T-118)

guard(`scripts/lib/guard.mjs`)가 다른 명령을 대신 실행하는 도구(`timeout`, `xargs`, `find -exec` 등) 뒤의 명령을 읽지 않아, 그냥 쓰면 막는 명령이 지나간다. 기획은 `product/features/guard-behind-tools/intent.md`, 앞선 결정은 `docs/adr/0025-guard-reads-commands-twice.md`. 지금 막는 것이 하나도 풀리지 않아야 하고, 평소 명령을 잘못 막는 것이 적어야 한다. guard는 실수를 막는 첫 겹이고, main으로 가는 push와 보호 파일은 pre-push, CODEOWNERS, CI가 다시 막는다.

## Q1. guard가 모르는 이름에 쓰는 명령
`git ls-files | xargs sed -i …`, `find . -name '*.mjs' -exec sed -i … {} +`는 무엇을 쓸지 실행해야 안다.
- a (추천): 통과시킨다. `sed -i … "$f"`가 지금 통과하는 것과 같다. 이름을 모르면 지금 막는 규칙(`rm -rf "$f"`)은 똑같이 막는다. 시작 폴더가 보호 경로인 `find scripts/lib … -exec sed -i`는 막는다.
- b: 쓰는 명령이면 모두 막는다. 놓치는 것이 적지만, 실제 명령 67,963개 가운데 이런 것이 46개 있고 `"$f"`를 쓴 꼴과 규칙이 달라진다.

## Q2. 어떤 도구까지 읽나
- a (추천): 작업 줄에 적힌 도구(`timeout`, `xargs`, `find -exec`, `caffeinate`, `stdbuf`, `npx -c`, `noglob`, `repeat`, `sudo -D`)와 guard가 이미 이름을 아는 `gtimeout`, `setsid`.
- b: `npm exec`, `pnpm dlx`, `parallel`, `watch`, `flock`, `script`까지. 실제 명령에는 거의 없었고, 도구마다 옵션 읽는 법을 확인해야 한다.

## Q3. 너무 깊거나 많아 읽는 데 오래 걸리는 명령
hook의 제한(10초)을 넘기면 명령이 막히지 않고 지나간다.
- a (추천): 도구를 열 겹 넘게 겹치거나 `find`의 시작 폴더와 명령을 곱한 수가 1,000을 넘으면 막는다. 실제 명령에는 없었다.
- b: 한도를 두지 않고 한계로 적는다.
