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
- 2026-12-27 패키지 관리자의 하위 명령과 버전 읽기 구현 → 시험 7개 실패 → 7개 통과 (human interventions: 0)
- 2026-12-27 확인(마친 코드): 실제 명령 70,770개에서 풀린 것 0개, 새로 막힌 것 51개(`vercel deploy` 44개, `vercel alias` 7개). 명령의 글은 보지 않고 막은 이유로만 셈(ADR 0046)
- 2026-12-27 확인: guard를 쓰는 시험 파일을 모두 돌려 465개 통과, 1개 실패. 실패한 `main-ci-by-name`(`auto-without-protection.test.mjs`)은 다른 시험과 함께 돌 때 한 번 실패했고, 혼자 두 번 돌려 모두 통과함. 컴퓨터가 바쁘면 main에서도 실패한다고 이미 등록된 문제(T-169)임
- 2026-12-27 확인 못 함: 패키지 관리자를 실제로 돌려 명령이 어떻게 전달되는지 견주는 시험(이 세션의 허락 검사가 거절해 하지 않음. 공식 문서, 도움말, npm의 소스로만 확인함)
- 2026-12-27 확인 못 함: `bun`이 실행 낱말 없이 배포 도구를 실행하는지와 yarn 1의 `exec` 옵션(문서에서 직접 확인하지 못함)
- 2026-12-27 확인 못 함: 전체 시험과 `scripts/verify`(CI가 돌림)
- 2026-12-27 self-correct: nothing due
- 2026-12-27 코드 검토 1회차: 치명적 1개(`npx --tag -p x vercel deploy`가 풀림), 큰 것 1개(`yarn exec`과 `bun exec`의 글), 작은 것 5개. 워크스페이스 폴더(bugs-1-r1-4)는 ADR 0046과 T-194에 한계로 적고 나머지는 모두 고침
- 2026-12-27 decision: 값을 받는 옵션을 목록으로 적지 않고, 분명한 스위치가 아니면 두 가지로 모두 읽음 — 검토자의 대안(bugs-1-r1-7). 목록은 빠지거나 틀리면 명령을 숨김 (by 자율 작업)
- 2026-12-27 확인(고친 코드): 실제 명령 70,972개에서 풀린 것 0개, 새로 막힌 것 51개(`vercel deploy` 44개, `vercel alias` 7개). 옵션을 무작위로 섞은 글 21,000개쯤을 세 번 돌려 풀린 것 0개(같은 시험이 1회차 커밋에서는 848개를 찾음)
- 2026-12-27 코드 검토 1회차의 지적 고침 → guard를 쓰는 시험 파일 전부 통과(471개, 실패 0개) (human interventions: 0)
