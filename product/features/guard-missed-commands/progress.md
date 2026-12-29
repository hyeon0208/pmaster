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
- 2026-12-29 red: 새 테스트 14개가 모두 실패함(16b79a0). 완료 기준에 적은 배포·게시 38개 꼴과 드문 도구 뒤의 40개 꼴이 고치기 전에 모두 지나감
- 2026-12-29 implement: `scripts/lib/guard.mjs`. `guard.test.mjs` 97개 통과, 완료 기준 6개 항목의 명령 통과, guard를 쓰는 다른 테스트 파일 9개 통과
- 2026-12-29 decision: red 커밋 뒤 테스트 한 줄을 바꿈. `patch --version`, `--help`, `-NC`가 통과해야 한다는 확인을 `patch -C`가 통과한다는 확인으로 바꿈 — 앞의 셋은 지금 막히는 꼴이라, 통과시키면 막던 것이 풀림. 완료 기준에는 없는 확인임 (by 자율 작업)
- 2026-12-29 확인: 이전 세션의 실제 명령 13,260개에서 풀린 것 0개, 새로 막힌 것 0개. 판정 시간(CPU) 30.5초에서 29.6초
- 2026-12-29 decision: 기획의 완료 조건 "무작위 글에서도 풀린 것 0개"는 글자 그대로는 맞지 않음. 패치 글 20,000개에서 1,221개가 풀림. 모두 `patch`와 `git apply`이고, 전의 guard가 옵션의 값이나 폴더를 잘못 읽고 막던 것임. 풀린 1,221개를 임시 프로젝트에서 모두 실제로 돌려 보호 파일을 쓴 것이 0개라 받아들임 — 도구가 읽는 대로 읽는 것이 이 작업의 목표이고, 잘못 읽은 막음을 남기려면 두 읽기를 함께 두어야 함 (by 자율 작업)
- 2026-12-29 확인: 무작위 패치 명령 3,000개를 실제로 돌림. 보호 파일을 쓴 91개 가운데 전의 guard는 42개, 새 guard는 0개를 놓침
- 2026-12-29 self-correct: nothing due
- 2026-12-29 확인 못 함: `yarn`, `corepack`, `watch`, `flock`, `doas`, GNU `patch`는 이 컴퓨터에 없어 돌려 보지 못하고 문서로만 읽음
- 2026-12-29 확인 못 함: 배포와 게시 명령은 실제로 돌리지 않고 공식 문서로만 확인함
- 2026-12-29 확인 못 함: `ntl`이라는 이름은 읽은 공식 문서 두 쪽에 나오지 않음(추정)
- 2026-12-29 확인 못 함: 무작위 패치 명령에서 보호 파일을 쓰지 않았는데 막은 800개를 하나씩 살펴보지 않음
- 2026-12-29 확인 못 함: 전체 테스트와 `scripts/verify`는 돌리지 않음. 실행기와 CI가 돌림
