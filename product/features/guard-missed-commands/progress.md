# guard-missed-commands 진행 기록

T-196: guard가 놓치는 배포와 패치 명령.

- 2026-12-29 task: T-196
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: 작지 않음 — 고치는 파일은 하나지만 명령을 막는 guard임
- 2026-12-29 확인: 이 컴퓨터에 남은 이전 세션의 서로 다른 명령 13,260개에서 센 수(글만 읽음): `npm` 1,161개, `npx` 93개, `git apply` 49개, `patch` 3개. `wrangler`, `netlify`, `pnpm`, `yarn`과 드문 실행 도구는 0개
- 2026-12-29 decision: `wrangler`와 `netlify`는 미리보기 배포도 막음 — 독립 의견 셋이 모두 a. `vercel`과 같음 (by 자율 작업)
- 2026-12-29 decision: 실서비스를 바로 바꾸는 `wrangler`의 다른 명령도 막고 `deploy --dry-run`은 통과함 — 독립 의견 셋이 모두 a (by 자율 작업)
- 2026-12-29 decision: 게시는 패키지 관리자 넷만 막고, 스크립트를 부르는 `run publish`는 통과함 — 독립 의견 셋이 모두 a (by 자율 작업)
- 2026-12-29 decision: 앞에 온 옵션은 배포 규칙의 모든 도구에서 두 가지로 읽음 — 독립 의견 셋이 모두 a. `vercel --debug ls`와 `pnpm -r run publish`가 통과하는 조건으로 (by 자율 작업)
- 2026-12-29 decision: 읽을 수 없는 패치는 폴더가 프로젝트를 담고 있을 때도 막음 — 독립 의견 셋이 모두 a (by 자율 작업)
- 2026-12-29 decision: `arch`, `doas`, `watch`, `flock`, `script`, `corepack`을 읽고 `parallel`과 `sudo -e`는 한계로 둠 — 독립 의견 셋이 모두 a (by 자율 작업)
- 2026-12-29 decision: 워크스페이스 옵션은 값이 있는 폴더일 때만 읽음 — 독립 의견 셋 가운데 둘이 b. 이름 찾기는 hook의 시간을 늘리고, 보호 파일은 CODEOWNERS와 CI가 다시 봄 (by 자율 작업)
- 2026-12-29 decision: `vercel <폴더>`와 `docker image push`도 막음 — 기획 검토(security-2)의 권고. 이미 막는 배포와 같은 일임 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 18 findings (14 fixed)
- 2026-12-29 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-29 approved: acceptance (bug, 6 items) by 자율 작업
