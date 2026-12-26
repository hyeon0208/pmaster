# guard-package-runners 진행 기록

T-172: npm exec와 pnpm dlx 뒤의 명령도 guard가 읽기.

- 2026-12-27 task: T-172
- 2026-12-27 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: 작지 않음 — 고치는 파일은 하나지만 명령을 막는 guard임
- 2026-12-27 확인: 이전 세션의 실제 명령 70,770개에서 센 수(글만 읽음): `npx` 3,523개, 버전을 붙인 `npx 이름@…` 198개(그 가운데 `npx vercel@…` 94개), `npm exec` 3개, `pnpm`을 쓴 것 7개, `yarn dlx` 1개, `bunx` 1개, `pnpm dlx`와 `pnpm exec` 0개
- 2026-12-27 decision: 패키지 실행 도구 뒤의 명령 이름에서 `@버전`을 떼고 판정함 — 독립 의견 셋이 모두 a. 실제로 가장 많이 쓴 꼴임 (by 자율 작업)
- 2026-12-27 decision: `npm exec`, `pnpm dlx`에 더해 `pnpm exec`, `yarn dlx`, `yarn exec`, `bunx`, `bun x`까지 읽음 — 독립 의견 셋이 모두 b. 연결한 프로젝트의 패키지 관리자가 저마다 다름 (by 자율 작업)
- 2026-12-27 decision: `pnpm vercel deploy`처럼 실행 낱말 없는 꼴은 뒤의 이름이 배포 규칙에 있을 때만 읽음 — 독립 의견 셋이 모두 a. `pnpm rm` 같은 자기 하위 명령을 잘못 막지 않으려고 (by 자율 작업)
- 2026-12-27 decision: `arch`, `doas`, `sudo -e`, `parallel`, `watch`, `flock`, `script`는 넣지 않고 새 작업으로 남김 — 독립 의견 셋이 모두 a (by 자율 작업)
- 2026-12-27 decision: 배포 규칙에 없는 배포 도구(`pnpm publish`, `yarn publish`, `bun publish`, `wrangler deploy`, `netlify deploy`)는 규칙을 더하지 않고 새 작업으로 남김 — 독립 의견 셋이 모두 b. 그냥 써도 지금 지나가는 다른 문제이고, 새로 막히는 것을 따로 재야 함 (by 자율 작업)
- 2026-12-27 review: plan 1 reviewers, 11 findings (9 fixed)
- 2026-12-27 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-27 red: 세 항목의 verify가 모두 실패하는 것을 보고 기준과 시험을 커밋함
