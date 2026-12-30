---
description: pmaster의 CI가 PR을 판정하는 법: 작업과 차례, 테스트를 네 대가 나눠 돌리고 그 결과를 믿는 조건, 결과를 다시 쓰는 완료 기준, 시간 표 새로 고치기
paths:
  - scripts/lib/verify/suite-part.mjs
  - scripts/lib/verify/suite-parts.mjs
  - scripts/lib/verify/reuse.mjs
  - scripts/lib/verify/suite-report.mjs
  - scripts/test/side-by-side.mjs
  - scripts/test/file-times.json
---
# CI의 검사

PR을 쓰는 프로젝트는 AI가 아니라 CI가 판정한다([0015](../../adr/0015-ci-judges-pull-requests.md)). 이 페이지는 그 작업들과, pmaster 자신의 긴 스크립트 테스트를 한 번만 돌리는 법이다.

## 작업

```mermaid
flowchart LR
  A[PR에 커밋] --> S["Script tests 1~4"]
  S --> V["Verify (scripts/verify)"]
  S --> B["Verify (base checks)"]
  A --> X["Scan secrets, projects.yml의 두 작업"]
```

| 작업 | 하는 일 |
|---|---|
| `Script tests (n/4)` | `npm run test:scripts`의 자기 몫. 하나가 실패해도 나머지는 끝까지 돈다. 한 몫은 20분에 끊는다. 다시 돌리면 결과를 덮어쓴다 |
| `Verify (scripts/verify)` | PR의 스크립트로 verify와 audit-run |
| `Verify (base checks)` | **들어갈 브랜치의** 스크립트로 같은 PR을 본다. PR이 검사를 느슨하게 고쳐 통과하지 못하게 한다. 도구는 설치 뒤에 꺼내고 audit-run을 PR의 코드보다 먼저 돌린다. 자기 `TASKS.md`가 있는 하위 프로젝트가 바뀌었으면 그것도 보고, `TASKS.md`만 지워서 빠져나갈 수 없다 |
| `Scan secrets` | 새 커밋의 비밀 값 |
| `projects.yml`: example-domain, pmx-init | 예제와 `pmx-init`이 만든 프로젝트. pmaster에만 있다. `ci.yml`은 연결한 프로젝트로 복사되므로 여기에 두었다 |

- 판정 작업은 몫이 실패해도 시작한다(`!cancelled()`). 실패했다고 건너뛰면 GitHub는 건너뛴 필수 검사를 **통과로** 센다.
- `Verify (base checks)`는 필수 검사로 등록하지 않는다. 검사를 정당하게 바꾸는 PR은 옛 검사로는 실패할 수 있다. 에이전트는 이것이 실패한 PR의 머지를 부탁하지 않고 까닭을 말한다. 자율 작업은 실패한 검사가 하나라도 있으면 머지하지 않는다. CI만으로 판정하는 변경은 CI가 모두 통과해야 하고, 고정한 도구로 이미 검사한 변경은 CI가 끝나기를 기다리지 않는다([0033](../../adr/0033-main-rule-optional-and-ci-not-awaited.md), [머지 관문](autonomous-merge-gate.md)).
- 같은 PR에 새 커밋이 오면 앞 커밋의 CI를 멈춘다. main의 실행은 멈추지 않는다. `ci.yml`과 `projects.yml`은 저마다 자기 것만 멈춘다. 묶는 이름에 워크플로 이름을 넣지 않으면 서로를 멈춘다.
- 이 저장소의 main 보호 규칙에는 필수 검사가 비어 있다. CI가 실패해도 GitHub가 사람의 머지를 막지 않는다. 사람이 그대로 두기로 했다(hyeonjun, 2026-12-28).
- 연결한 프로젝트로 가는 `ci.yml`에는 나누기와 멈추기가 없다. `# pmx-init: pmaster-only | backend | frontend | elsewhere <값>` 표시가 줄, 작업, `env:` 덩어리를 빼거나 바꾼다. 그쪽 파일의 맨 위나 작업의 머리를 바꾸면 `/pmx-update`가 검사가 약해지는 변경으로 보아 사람의 승인을 따로 받는다.

## 나눠 돌리기 (`suite-part.mjs`)

- 폴더의 테스트 파일을 긴 것부터, 그때까지 맡은 시간이 가장 적은 대에 준다. 시간은 `scripts/test/file-times.json`(파일 이름과 초)에서 읽는다. 표에 없거나 값이 이상하면 평균으로, 아는 값이 하나도 없으면 모두 1로 친다. 표는 고르게 하는 데만 쓰므로 낡아도 **빠지는 테스트는 없다.**
- 남기는 것: 통과한 테스트(`part-<n>.jsonl`), 출력(`.log`), 실패한 테스트(`.reports/`), 파일마다 걸린 초(`.times.json`), 그리고 끝까지 돈 뒤에만 무엇을 어느 내용(git tree)으로 돌려 어떻게 끝났는지(`.json`).
- Node에 든 모듈만 불러 쓴다. 이 파일을 바꾼 PR의 결과를 쓰지 않는다는 규칙이 불러온 파일까지 미치지 않기 때문이다.

표를 새로 고칠 때([0057](../../adr/0057-ci-shares-test-files-by-how-long-they-take.md)):

```bash
gh run download <실행 번호> --pattern 'suite-part-*' --dir <빈 폴더>
jq -S -s add <빈 폴더>/*/part-*.times.json > scripts/test/file-times.json
```

새 표가 정말 빨라지는지 먼저 셈해 본다. 지난번에는 30~60초뿐이라 바꾸지 않았고, `scripts/test/ci-in-parts.test.mjs`의 진짜 표를 보는 테스트는 나눈 두 파일이 한 대에 놓이는 표에서 실패할 수 있었다([배운 점](../lessons/check-speed.md)).

## 결과를 믿는 조건 (`suite-parts.mjs`의 `takeParts`)

| 받은 것 | verify가 하는 일 |
|---|---|
| 이 내용에서 실패한 몫이 하나라도 읽힘 | 다시 돌리지 않고 NOT VERIFIED. 실패한 테스트의 이름을 알림 |
| GitHub가 `tests`가 성공했다고 하고, 모든 번호가 한 번씩 있고, 같은 내용이고, 모든 테스트 파일에 통과한 테스트가 있음 | 그 결과를 씀. 보고에 적음 |
| 그 밖 | 전처럼 직접 모두 돌리고, 받은 것을 쓰지 않은 까닭을 적음 |

- 모르면 느려질 뿐 검사가 줄지 않는다. 멈춘 몫은 결과가 없어서 verify가 직접 돌리고, 무엇이 멈췄는지 알린다.
- 결과를 만드는 파일(`MAKES`: `package.json`, `.npmrc`, `ci.yml`, `suite-report.mjs`, `suite-part.mjs`, `failures-report.mjs`, `side-by-side.mjs`)을 바꾼 PR은 늘 직접 돌린다. 그런 PR은 네 대를 기다린 뒤 또 돌아 오래 걸린다. 결과를 만드는 일에 파일을 더 쓰면 이 목록에도 넣는다.
- 결과 파일은 테스트가 쓸 수 있는 자리에 있으므로, 통과는 GitHub가 말하는 작업의 결과(`PMX_VERIFY_SUITE_ENDED`)가 성공일 때만 받는다.
- GitHub Actions 안에서만 본다(`givenParts`). 이 표시는 누구나 켤 수 있으므로, 이렇게 얻은 VERIFIED는 Stop hook이 믿는 기록에 남기지 않고 `scripts/land`는 결과 폴더를 넘기지 않는다. 변수는 읽자마자 지워 테스트가 띄운 verify에 새지 않는다.
- 결과는 커밋이나 실행 번호가 아니라 파일 내용(git tree)에 묶는다. 내용이 같으면 결과도 같은 것을 말한다.

## 완료 기준이 결과를 다시 쓰기 (`reuse.mjs`)

전체 테스트가 방금 통과시킨 테스트만 가리키는 완료 기준은 다시 돌리지 않는다([0019](../../adr/0019-suite-results-reused-for-acceptance.md)). pmaster 자신의 `test:scripts`에만 한다.

- `node --test [--test-name-pattern '…'] <파일>.test.mjs …` 꼴 그대로일 때만(`PLAIN`), 그리고 파일마다 맞는 테스트가 하나 이상 있고 모두 통과했을 때만이다. 건너뛴 테스트는 통과가 아니다.
- 옆에 `<이름>-2.test.mjs`가 있으면 두 파일의 기록을 함께 본다. 어느 한쪽에라도 돈 테스트가 없으면 직접 돌린다. 앞의 파일만 보면 나머지 절반에서 건너뛴 테스트를 모른다.
- Node는 테스트가 없는 파일도 통과한 것으로 적는다. `testsOf`가 그런 기록을 뺀다.
- main에 없던 새 기준은 언제나 직접 돌린다. 통과 기록을 만드는 파일(`SAYS`)을 바꾼 변경에서는 다시 쓰지 않는다.

## 긴 테스트 파일 (`scripts/test/side-by-side.mjs`)

Node는 파일은 함께 돌려도 한 파일의 테스트는 하나씩 돌린다. 대부분 프로세스를 기다리는 긴 파일은 `node:test` 대신 이것의 `test`를 쓴다.

- 파일을 프로세스 넷에서 다시 돌려 저마다 자기 몫만 하고, 결과를 이름으로 모은다. 그래서 이름이 겹치면 오류다. 한 프로세스 안에서 함께 돌리지 않는 까닭: 테스트가 `process.env`와 `PATH`를 바꾼다.
- 함께 돌면 테스트 하나하나는 조금 느려진다. 이 방법으로 바꾸는 파일은 기다림의 제한(고장 난 실행을 끊으려는 것)도 늘린다(T-200).
- `testInTwo`는 CI에서만(`PMX_TEST_IN_TWO`) `<이름>.test.mjs`와 그것을 불러오기만 하는 `<이름>-2.test.mjs`가 절반씩 돌린다. 다른 때는 앞의 파일이 모두 돌리고, 둘째에는 그렇다고 말하는 테스트 하나만 있다. 지금은 `auto-handover-work`가 쓴다. 이 변수는 읽은 쪽이 바로 지우고 verify도 지운다. 테스트가 시작한 다른 실행이 절반만 돌지 않게 하려는 것이다.
- 앞의 파일은 시작할 때 둘째를 띄워 누구의 테스트를 돌리는지 묻고, 자기 것이 아니면 실패한다. 절반이 말없이 빠지지 않는다.
- 테스트를 다른 파일로 옮기지 않는 까닭: 파일마다 세는 [테스트 세기](test-counting.md)가 지운 것으로 보고, main의 완료 기준이 그 파일을 이름으로 부른다.

## 한계

- 같은 테스트가 PR에서 한 번만 돈다. 가끔만 실패하는 테스트가 그대로 들어갈 수 있다. main의 CI가 한 번 더 돌린다.
- 실패한 몫은 다시 돌리지 않으므로 가끔만 실패하는 것(flaky)인지 가리지 못한다.
- `Verify (base checks)`도 PR의 `package.json`에 적힌 명령을 돌린다. 워크플로를 바꾸는 PR은 보호 경로 표시로 드러나고, 검사 명령을 바꾸는 PR은 사람이 그 변경을 직접 봐야 한다. 자율 작업에서는 실행기가 시작할 때 고정한 명령으로도 검사한다.
- 문제를 PR을 연 뒤에 알게 된다.
- PR 하나가 한 번에 작업을 최대 7개 돌린다. GitHub의 무료 한도는 동시에 20개라, PR 셋이 같은 때 시작하면 일부가 잠깐 기다린다.

왜 이렇게 했나: [결정](../decisions/check-speed.md), [0055](../../adr/0055-ci-shares-the-script-tests-over-four-machines.md). PR을 여는 쪽: [land](landing.md). 실행기가 CI를 읽는 법: [머지 관문](autonomous-merge-gate.md).

원본: `product/features/ci-judges/`, `product/features/ci-speed/`, `product/features/ci-in-parts/`, `product/features/ci-by-time/`, `product/features/long-test-files/`의 기획서와 검토 기록(커밋 f3fddf00), 결정 기록 0015, 0019, 0055, 0057

코드와 견줌: 2026-12-31 (f3fddf005c1c)
