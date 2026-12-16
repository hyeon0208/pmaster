# T-011 결정할 것 (auto-env-tests)

배경: 자율 작업 리더 세션은 `PMX_AUTO_RUN`·`PMX_AUTO_ROLE=leader`·`PMX_AUTO_RUNNER=1` 환경 변수를 가진다. 그 세션에서 `scripts/verify`가 `scripts/test/*.test.mjs`를 돌리면 10개가 실패한다.
- stop-hook.test.mjs 9개: 테스트가 `{ ...process.env }`로 stop-hook을 띄우는데, stop-hook은 `PMX_AUTO_RUN`이 있고 고정 복사본이 아니면 바로 끝난다(출력 없음 → json null).
- auto-guard.test.mjs 1개: 같은 프로세스 안에서 `checkBash("git config user.name x")`를 부르는데 guard가 `process.env.PMX_AUTO_RUN`을 읽어 막는다.
변수를 지우고 돌리면 모두 통과. CI와 실행기 관문은 이 변수가 없어서 통과.

## Q1. 어디서 고칠까
- A(추천): 두 테스트 파일 맨 위에서 `process.env`의 `PMX_AUTO_` 로 시작하는 키를 모두 지운다. 띄우는 프로세스(펼친 env)와 같은 프로세스 안 호출 둘 다 고쳐진다. 이미 resume-and-list·protected-approve 테스트가 같은 접두어로 지운다. 작업 줄의 files 두 개만 바뀐다.
- B: 테스트마다 env를 만들 때만 지운다(stop-hook의 hook(), auto-guard의 setup()). 같은 프로세스 안 checkBash는 따로 처리해야 해서 고칠 곳이 늘어난다.
- C: scripts/verify(또는 공용 test 도우미)가 테스트를 돌릴 때 PMX_AUTO_*를 지운다. 모든 테스트 파일에 한 번에 듣지만, 검사 장치를 바꾸고 `node --test`를 직접 돌리면 그대로 실패한다.

## Q2. 지우는 범위
- A(추천): `PMX_AUTO_` 접두어 전부(RUN, ROLE, RUNNER, HOME, WORK). 테스트가 필요한 값은 이미 직접 넣는다.
- B: 작업 줄 글자대로 RUN·ROLE 둘만.

## Q3. 재현 기준(acceptance, kind bug)
- A(추천): 두 항목 — 각 파일을 리더 env를 명령 안에서 강제로 넣고 돌린다:
  `env PMX_AUTO_RUN=20261215-999999 PMX_AUTO_ROLE=leader node --test scripts/test/stop-hook.test.mjs` (재현 항목 먼저), auto-guard도 같게. CI·실행기 env에서도 고치기 전 커밋에서 실패하고 고친 뒤 통과한다(T-014의 GITHUB_BASE_REF 함정 피함).
- B: A에 더해 `npm run test:scripts` 전체를 리더 env로 도는 세 번째 항목(약 76초 추가). 다른 파일이 나중에 같은 실수를 하면 잡지만 verify가 매번 느려진다.
