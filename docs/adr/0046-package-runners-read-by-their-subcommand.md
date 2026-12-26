---
description: Read when you wonder how the guard reads the command behind npm exec, pnpm dlx, yarn or bunx, why a version after a name is dropped, which deploys still pass, or want to add a package manager.
---
# 0046 패키지 관리자는 실행하는 하위 명령일 때만 앞에 붙는 도구로 읽는다

- 날짜: 2026-12-27
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/guard-package-runners/` (TASKS.md T-172)

## 맥락

guard는 앞에 붙는 도구를 표(`RUNNERS`, `docs/adr/0043-one-table-of-tools-that-run-a-command.md`)에서 한 낱말로 찾는다. `npm exec`과 `pnpm dlx`는 두 낱말이라 읽지 못했고, `npx vercel@latest`는 이름이 규칙의 `vercel`과 달라 지나갔다. 배포는 pre-push와 CI가 잡지 못한다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 표의 한 줄에 실행하는 하위 명령을 적음 | 도구를 더할 때 한 줄. `npm publish`와 `npm install`은 전처럼 읽음 | 값을 띄어 받는 옵션을 표에 적어야 하위 명령을 찾음 |
| `npm`을 `env`처럼 늘 벗김 | 코드가 짧음 | `npm install`이 `install` 명령으로 읽힘 |
| 읽기 전에 `npm exec`을 `npx`로 바꿔 씀 | 표가 그대로임 | `npm -c '…' exec`과, 값이 없는 pnpm의 `-c`가 맞지 않음 |

## 결정

- 표에 네 가지를 더한다. `sub`: 명령을 실행하는 하위 명령. `bins`: 실행 낱말 없이도 설치된 도구를 이름으로 실행함. `shell`: 남은 낱말을 이어 셸에 넘기는 스위치. `pkg`: 명령 이름에 버전이 붙을 수 있음.
- 실행 낱말 없는 꼴(`pnpm vercel deploy`, `yarn run vercel deploy`)은 이름이 배포 규칙(`DEPLOY`)에 있을 때만 읽는다. `pnpm rm`, `pnpm patch`, `pnpm env`는 pnpm 자신의 명령이라서다.
- 이름 뒤의 `@버전`을 떼고 판정한다. `vercel@npm:other`처럼 다른 패키지를 가리키면 떼지 않는다. `startsFile`의 버전 정규식은 더 좁은 채로 둔다: 넓히면 지금 막는 것이 풀린다.
- 규칙은 더하지 않는다. 첫째 읽기가 벗기는 이름(`FIRST_READING`)도 그대로다.

## 결과

- 이전 세션의 실제 명령 70,770개에서 풀린 것 0개, 새로 막힌 것 51개. 막은 이유로 세면 `vercel deploy` 44개, `vercel alias` 7개이고, 둘 다 버전 없이 쓰면 전부터 막던 것이다. 판정 시간은 거의 같다(잰 두 번 모두 새 guard가 2%쯤 짧았고, 이만한 차이는 오차로 본다).
- `npx vercel@latest --version`도 막힌다. `npx vercel --version`과 같다.
- `yarn npm publish`도 막힌다. 이름이 배포 규칙과 같은 스크립트(`pnpm run vercel`)는 막힐 수 있다.
- 옵션과 하위 명령은 공식 문서, 도움말, npm의 소스로 읽었다. 도구를 실제로 돌려 견주지는 않았다.
- ADR 0043의 "여전히 읽지 못하는 것" 가운데 `npm exec`, `pnpm dlx`, 버전을 붙인 이름은 이제 읽는다.
- 여전히 지나가는 것: 규칙에 없는 배포(`pnpm publish`, `yarn publish`, `bun publish`, `npm --prefix x publish`, `wrangler deploy`, `netlify deploy`, T-193), 드문 도구(`arch`, `doas`, `sudo -e`, `parallel`, `watch`, `flock`, `script`, T-194), `pnpm git push …`처럼 실행 낱말 없이 배포가 아닌 명령을 쓴 꼴, `yarn workspace web …`, `yarn workspaces foreach … exec`, `corepack pnpm …`, 표에 없는 옵션이 값을 띄어 받는 꼴, `npm exec vercel --package vercel deploy`처럼 이름 뒤에 온 npm의 옵션, `package.json`의 스크립트 안에 있는 명령.
