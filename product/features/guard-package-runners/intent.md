# npm exec와 pnpm dlx 뒤의 명령도 guard가 읽기 (guard-package-runners) intent

- 종류: 버그 (TASKS.md T-172)
- 인터뷰 생략: 무엇이 잘못됐는지, 무엇이 성공인지가 작업 줄에 있음

## 한 장 요약

- 무엇·누구: guard는 AI의 실수를 막는 첫 번째 장치다. `npx vercel deploy`는 막지만 같은 일을 하는 `npm exec -- vercel deploy`, `pnpm dlx vercel deploy`, `npx vercel@latest deploy`는 지나간다. 배포는 pre-push와 CI가 잡지 못한다. 패키지를 실행하는 도구 뒤의 명령도 그냥 쓴 것처럼 판정하게 한다.
- 성공 기준: 아래 표의 꼴 뒤에 온 명령을 그냥 쓴 것과 같은 규칙으로 막는다. 지금 막는 것은 하나도 풀리지 않는다. `npm test`, `npm install`, `pnpm add vercel` 같은 평소 명령은 지금처럼 통과한다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| 버전을 붙인 이름 | 패키지 실행 도구 뒤에서 명령 이름의 `@버전`을 떼고 판정 | 독립 의견 셋 모두. 실제로 가장 많이 쓴 꼴(`npx vercel@…` 94개) |
| 도구의 범위 | `npm exec`(`npm x`), `pnpm dlx`와 `pnpm exec`(`pn`, `pnpx`, `pnx`), `yarn dlx`와 `yarn exec`, `bunx`, `bun x` | 독립 의견 셋 모두. 연결한 프로젝트의 패키지 관리자는 저마다 다름 |
| 실행 낱말 없이 쓴 꼴 | `pnpm vercel deploy`, `yarn vercel deploy`, `yarn run vercel deploy`처럼 뒤의 이름이 배포 규칙에 있을 때만 읽음. 이름은 `DEPLOY` 표에서 가져옴 | 독립 의견 셋 모두. 자기 하위 명령(`pnpm rm`, `pnpm patch`)을 명령으로 읽지 않으려고 |
| 드문 도구(`arch`, `doas`, `sudo -e`, `parallel`, `watch`, `flock`, `script`) | 넣지 않고 새 작업으로 남김 | 독립 의견 셋 모두. 진짜 쓴 것인지 확인되지 않음 |
| 규칙 | 새로 만들지 않음. 꺼낸 명령에 이미 있는 규칙을 씀 | ADR 0043과 같은 방법 |
| 바꾸는 보호 파일 | `scripts/lib/guard.mjs` 하나 | |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇이 잘못됐나

guard는 앞에 붙는 도구를 표(`RUNNERS`)에서 한 낱말로 찾는다. `npm exec`은 두 낱말이라 표에 넣을 수 없었고, `vercel@latest`는 규칙에 적힌 `vercel`과 이름이 달라 지나간다.

## 고침

1. 표의 한 줄에 실행하는 하위 명령(`sub`)을 적을 수 있게 한다. `npm`, `pnpm`, `pn`, `yarn`, `bun`은 자기 옵션 뒤의 첫 낱말이 그 하위 명령일 때만 도구로 읽고, 아니면 지금처럼 읽는다. 그래서 `npm publish`는 계속 막고 `npm install`은 계속 통과한다.
2. `pnpm`, `yarn`, `bun`은 그 낱말(또는 `run`과 그 옵션 뒤의 낱말)이 배포 규칙에 있는 이름일 때도 도구로 읽는다. 규칙에 `npm`이 있어 `yarn npm publish`(yarn의 게시 명령)도 막히게 된다.
3. 명령을 받는 방법이 다르다. npm의 `-c`는 값이 명령인 글이고, pnpm의 `-c`(`--shell-mode`)는 값이 없고 남은 낱말을 이어 셸에 넘긴다. pnpm의 `-C`와 `--dir`, yarn과 bun의 `--cwd`는 `cd`와 같다. 옵션은 명령 이름 앞에 있는 것만 도구의 것으로 읽는다: `pnpm exec eslint -c eslint.config.js .`의 `-c`는 eslint의 것이다.
4. (코드 검토 뒤 바꿈) 값을 받는 옵션을 목록으로 적지 않는다. 값이 없는 것이 분명한 옵션이 아니면 다음 낱말을 값으로 본 때와 명령으로 본 때를 모두 판정한다. `npx`도 같다: 지금은 `npx --prefix web vercel deploy`가 `web`을 명령으로 봐서 지나간다. 실제 명령에도 `npx --prefix`가 6번 있었다.
5. 패키지 실행 도구 뒤의 명령 이름에서 `@버전`을 뗀다. `이름@npm:다른이름`처럼 다른 패키지를 가리키는 꼴은 그대로 둔다. `startsFile`의 버전 정규식은 바꾸지 않는다: 넓히면 지금 막는 것이 풀린다.

첫째 읽기가 벗기는 이름(`FIRST_READING`)은 그대로다(ADR 0043). 새 도구는 둘째와 셋째 읽기가 읽는다.

## 버린 방법

| 방법 | 버린 이유 |
|---|---|
| 명령을 읽기 전에 `npm exec`을 `npx`로 바꿔 쓰기 | `npm -c '…' exec`처럼 옵션이 앞에 오는 꼴과 pnpm의 `-c`가 맞지 않는다 |
| `npm`을 `env`처럼 언제나 벗기기 | `npm install`이 `install` 명령으로, `npm publish`가 `publish`로 읽힌다 |
| 옵션을 몰라도 되게 뒤의 모든 낱말을 명령으로 보기 | `pnpm add vercel`, `npx skills find vercel` 같은 평소 명령이 막힌다 |

## 잘못 막을 위험

- 완료 조건: 이전 세션의 실제 명령을 고치기 전과 후의 guard로 견주어(글만 읽음) 풀린 것이 0개이고, 새로 막힌 것은 막은 이유별로 세어 맞게 막힌 것인지 본다. 명령의 글에는 개인정보가 있을 수 있어 개수만 적는다. 그 수와 판정 시간은 `docs/adr/`의 새 기록에 남긴다. 고치기 전에도 통과하는 확인이라 `acceptance.json`의 항목은 될 수 없다.
- `npx vercel@latest --version`은 새로 막힌다. `npx vercel --version`이 지금 막히는 것과 같다(하위 명령이 없는 `vercel`은 배포).
- `pnpm run vercel`처럼 배포 도구와 이름이 같은 스크립트는 막힐 수 있다.

## 범위 밖

- `pnpm publish`, `yarn publish`, `bun publish`, `npm --prefix x publish`, `wrangler deploy`, `netlify deploy`: 배포 규칙 자체의 빈틈이라 새 작업으로 남긴다.
- `pnpm git push origin main`처럼 실행 낱말 없이 배포가 아닌 명령을 쓴 꼴. main push는 pre-push와 GitHub 보호 규칙이 다시 막는다. 도구의 이름(`env`, `exec`)까지 읽으면 pnpm 자신의 하위 명령과 섞인다.
- `yarn workspace web …`, `yarn workspaces foreach … exec`, `corepack pnpm dlx …`.
- `npm exec vercel --package vercel deploy`: npm은 `--` 앞이면 이름 뒤의 옵션도 자기 것으로 읽는다. 값을 붙여 쓴 `--package=vercel`은 읽는다.
- `npm exec -w web`, `pnpm --filter web exec`이 바꾸는 폴더.
- `package.json`의 스크립트 안에 있는 명령(`npm run deploy`).
- 드문 도구(위 표).

## 결정

- 두 낱말 도구를 표에 넣은 것과 남는 한계는 `docs/adr/`의 새 기록에 남긴다. ADR 0043은 고치지 않는다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- `bun`에도 실행 낱말 없는 꼴을 적용함 (추정): `yarn`과 같은 방식이라고 봄. 배포 도구 이름일 때만이라 잘못 막을 일이 적음
- 옵션과 하위 명령은 공식 문서, 도움말, npm의 소스로 확인함 (추정): 도구마다 실제로 실행해 견주는 시험은 허락되지 않아 하지 못함

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
