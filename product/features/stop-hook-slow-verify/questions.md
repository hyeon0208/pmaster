# stop-hook-slow-verify 결정할 질문 (T-211)

Stop hook은 작업이 In Progress일 때 멈출 때마다 `scripts/verify`를 돌려 VERIFIED가 아니면 멈춤을 막는다(`maxIterations`번까지, 기본 3). Claude Code는 이 hook을 20분만 기다리고(`.claude/settings.json`), 넘으면 판단 없이 끊는다. verify의 검사 하나는 40분까지 걸릴 수 있다. 그래서 CI가 판정하지 않는 프로젝트에서 verify가 느리면 확인 없이 멈출 수 있다. `.claude/settings.json`은 이번 작업에서 바꿀 수 없다. 기획: `product/features/stop-hook-slow-verify/intent.md`, 코드: `scripts/lib/stop-hook.mjs`, `scripts/lib/verify/main.mjs`.

## Q1. verify가 hook의 제한 안에 끝나지 않으면
- a (추천): hook이 19분에 verify를 끝내고 멈춤을 막는다. 에이전트가 verify를 배경에서 끝까지 직접 돌리게 하고, 그 VERIFIED를 다음 멈춤에서 인정한다(Q2). 얼마나 느린 프로젝트든 확인하고 멈출 수 있다.
- b: 막기만 하고 다음 멈춤에서 다시 돌린다. 간단하지만 늘 다시 끊겨 약 1시간 뒤 확인 없이 허락된다.
- c: 코드는 두고, 사람이 제한을 늘리도록 문서에만 적는다. 늘린 값을 넘는 프로젝트에는 같은 문제가 남는다.

## Q2. 이미 받은 VERIFIED를 언제 인정하나 (내용의 해시가 같을 때만)
- a (추천): 언제나. 에이전트가 방금 VERIFIED를 받았으면 hook이 같은 검사를 다시 하지 않아 모든 프로젝트에서 멈춤이 빨라진다. 환경만 바뀐 것은 못 보지만 판정 에이전트와 `scripts/land`가 다시 돌린다.
- b: 바로 앞의 멈춤이 시간 때문에 막혔을 때만. 지금 동작을 덜 바꾸지만, 느린 프로젝트에서는 먼저 verify를 돌렸어도 매번 19분을 한 번 버린다.

## Q3. 시간 때문에 막은 것도 `maxIterations`에 세나
- a (추천): 센다. 끝없이 막히지 않고, 다 쓰면 지금처럼 허락하고 progress.md에 기록이 남는다.
- b: 세지 않는다. 확인 없이는 멈출 수 없지만, verify가 정말 끝나지 않는 프로젝트에서는 영원히 막힌다.
