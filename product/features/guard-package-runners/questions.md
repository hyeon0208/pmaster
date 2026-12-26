# guard-package-runners 결정할 질문 (T-172)

guard(`scripts/lib/guard.mjs`)는 `npx vercel deploy`를 막지만, 같은 일을 하는 `npm exec -- vercel deploy`, `pnpm dlx vercel deploy`, 버전을 붙인 `npx vercel@latest deploy`는 지나간다. 배포는 pre-push와 CI가 잡지 못한다. 앞선 결정은 `docs/adr/0043-one-table-of-tools-that-run-a-command.md`(도구를 표 하나 `RUNNERS`로 읽음)와 `docs/adr/0025-guard-reads-commands-twice.md`. 지금 막는 것이 하나도 풀리지 않아야 하고, 평소 명령(`npm test`, `npm install`, `pnpm add`)을 잘못 막지 않아야 한다. guard는 실수를 막는 첫 겹이다.

이전 세션의 실제 명령 70,770개 가운데: `npx` 3,523개, `npx 이름@버전` 198개(`npx vercel@…` 94개), `npm exec` 3개, `pnpm`을 쓴 것 7개, `yarn dlx`와 `bunx` 1개씩, `pnpm dlx`와 `pnpm exec` 0개.

## Q1. 버전을 붙인 이름
- a (추천): `npx`, `npm exec`, `pnpm dlx`처럼 패키지를 실행하는 도구 뒤에서는 명령 이름의 `@버전`을 떼고 이미 있는 규칙으로 판정한다. `npx vercel@latest --prod`는 막고 `npx vercel@latest ls`는 통과한다. 실제로 가장 많이 쓴 꼴이다.
- b: 이번에는 `npm exec`와 `pnpm dlx`만 읽고 버전은 남긴다.

## Q2. 어떤 도구까지 읽나
- a: 작업 제목의 `npm exec`(같은 명령인 `npm x`)와 `pnpm dlx`(같은 명령인 `pnpx`, `pnx`, `pn dlx`), 그리고 `pnpm exec`.
- b (추천): a에 더해 같은 일을 하는 `yarn dlx`, `yarn exec`, `bunx`, `bun x`. 표에 한 줄씩이다. guard는 연결한 프로젝트에서도 돌고, 그곳의 패키지 관리자는 저마다 다르다.

## Q3. 실행 낱말 없이 쓴 꼴
`pnpm vercel deploy`와 `yarn vercel deploy`는 공식 문서대로 `exec`를 줄여 쓴 것이다(그 이름의 스크립트가 없을 때).
- a (추천): 뒤의 이름이 배포 규칙에 있는 도구(`vercel`, `fly`, `terraform` 등)일 때만 명령으로 읽는다. `pnpm rm`, `pnpm patch`, `pnpm install`처럼 자기 하위 명령은 읽지 않아 평소 명령을 잘못 막지 않는다.
- b: 읽지 않고 한계로 적는다. 코드가 조금 짧지만 pnpm과 yarn에서 가장 흔하게 쓰는 배포 꼴이 지나간다.

## Q4. 작업 줄에 함께 적힌 드문 도구
`arch`, `doas`, `sudo -e`, `parallel`, `watch`, `flock`, `script`. 작업 줄은 "쓰는 것이 보일 때 더함"이라고 적었다. 대충 센 수는 `parallel` 6개, `script` 4개, `watch` 3개, `arch` 1개, `sudo -e` 1개, `doas`와 `flock` 0개이고, 진짜 그 도구를 쓴 것인지는 확인하지 못했다.
- a (추천): 이번에 넣지 않고 한계로 남긴다.
- b: 함께 넣는다. 도구마다 옵션 읽는 법을 확인해야 한다.
