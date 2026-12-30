---
description: verify가 실패한 테스트의 이름을 테스트 도구의 보고서에서 읽는 법: 도구마다 받는 곳, 실패 서명, 믿지 않는 입력으로 다루는 규칙
paths:
  - scripts/lib/verify/test-reports.mjs
  - scripts/lib/verify/failures-report.mjs
  - scripts/lib/verify/signature.mjs
  - scripts/lib/verify/tap.mjs
---
# 실패한 테스트의 이름

`scripts/verify`는 실패한 테스트를 `파일(클래스) > 묶음 > 이름`으로 적는다. 이름은 테스트 도구가 기계가 읽게 쓴 보고서에서 읽고, 보고서가 없을 때만 출력에서 고른다. 고른 이름은 보고서의 `failed tests`, `result.json`의 `failed`, 실패 서명, 실수 기록에 쓰인다.

## 흐름

```mermaid
flowchart LR
  R["run.mjs: 명령 한 번"] -->|"PMX_TEST_REPORTS=빈 폴더"| T["테스트 도구"]
  T --> N["node: failures-report.mjs의 *.jsonl"]
  T --> X["vitest, Playwright: JUnit XML"]
  T --> G["Gradle: build/test-results"]
  N --> F["test-reports.mjs: 실패한 테스트"]
  X --> F
  G --> F
  O["출력"] -.->|"보고서에 실패가 없을 때"| L
  F --> L["run.mjs: 시도마다 실패 목록 하나"]
  L --> S["signature.mjs: 실패 서명"]
```

| 도구 | 보고서를 받는 법 |
|---|---|
| node | verify가 `failures-report.mjs`를 붙인다(`withReporter`): 옵션과 파일만 있는 `node --test …` 완료 기준에는 명령에, 그런 명령 하나뿐인 `npm run …`(`test:scripts`)에는 `NODE_OPTIONS`로(`pre…`, `post…` 스크립트가 있으면 붙이지 않는다). 테스트는 원래의 `NODE_OPTIONS`를 받는다. 다른 꼴의 명령은 그대로 돌린다. 로그에는 실제로 돌린 명령을 적는다 |
| vitest, Playwright | 설정이 `PMX_TEST_REPORTS`가 있을 때 JUnit 보고서를 더한다. vitest는 목록을 적으면 원래의 리포터를 쓰지 않으므로 `default`(GitHub에서는 `github-actions`도)를 함께 적는다. 빠지면 로그에 오류가 없고, 없는 패키지를 알아보지 못해 판정이 바뀐다. 연결한 프로젝트는 스스로 더한다 |
| Gradle | `build/test-results/*/TEST-*.xml` 가운데 이 명령이 시작한 뒤에 쓰인 것. 명령을 돌린 폴더와 그 아래 두 단계까지 찾는다. verify가 Gradle 명령 둘을 동시에 돌렸으면 읽지 않는다 |
| CI의 네 부분 | 부분마다 `part-<n>.reports/`를 함께 올리고 `suite-parts.mjs`가 읽은 뒤 지운다. 함께 올리는 로그에 없는 글은 들어 있지 않다 |
| 그 밖 | JUnit XML을 그 폴더에 바로 쓰면 읽는다. 없으면 출력에서 고른다. TAP 출력에는 파일과 묶음도 있어 `tap.mjs`가 보고서와 같은 이름으로 읽는다. 다른 출력은 파일이나 묶음이 빠질 수 있다 |

## 규칙

- 무엇이 실패했는지는 시도마다 한 번, `run.mjs`에서 정한다. 서명, `failed tests`, 실수 기록은 그 목록만 쓰고 출력을 다시 읽지 않는다. 한 번 실패한 뒤 통과한 검사는 실패한 시도의 것을 쓴다.
- 실패를 적는 리포터(`failures-report.mjs`)와 통과를 적는 리포터(`suite-report.mjs`)는 다른 파일이다. 통과를 적는 쪽이나 `package.json`을 바꾸면 CI가 모든 완료 기준을 하나씩 다시 돌린다([0055](../../adr/0055-ci-shares-the-script-tests-over-four-machines.md)).
- 보고서는 이름에만 쓴다. 통과와 실패는 종료 코드가 정한다. 리포터 안의 오류는 삼켜서 종료 코드를 바꾸지 않는다.
- 보고서는 테스트 코드가 쓰는 글이다. 폴더는 명령마다 새로 만들고, 보통 파일만 읽고, 크기와 개수를 제한하고(하나 16MB, 모두 64MB, 5000개), 읽지 못한 보고서는 없는 것으로 보고 stderr에 한 줄 적는다. DOCTYPE이 있거나 끝이 잘린 XML도 읽지 않는다. 읽는 정규식은 글이 길어도 걸리는 시간이 길이에 비례해야 한다. 이름은 한 줄로 만들고 300자가 넘으면 자른 뒤 전체의 해시를 붙인다. 서명이 progress.md에 적히고 다른 검사가 그 파일의 줄을 읽기 때문이다.
- 보고서는 읽은 뒤 늘 지운다. CI가 증거 폴더를 올리는데, XML에는 화면에 없던 출력이 들 수 있다.
- verify의 리포터는 변수를 읽은 뒤 환경에서 지운다. 테스트가 띄운 프로세스가 같은 폴더에 쓰지 못하게 하려는 것이다. 리포터를 붙이지 않는 명령(vitest, TAP으로 내는 명령 등)의 테스트에는 변수가 보인다.
- 서명은 이름순 첫 실패 테스트 하나다. 숫자는 남기고, 실행마다 달라지는 것(UUID, 긴 16진수, 날짜와 시각, 임시 경로)만 지운다. 파일이 테스트 밖에서 실패했으면(읽지 못함, 테스트가 끝난 뒤의 오류) 원인도 넣는다. 원인을 모르면 파일만 넣는다.
- node의 리포터는 하위 테스트 때문에 실패한 묶음과 `todo`를 적지 않는다.
- 실패한 테스트가 보고서에 없으면(린트나 빌드에서 멈춤) 출력에서 고른다. 통과한 줄, 건너뛴 줄, 묶음 제목, 도구의 머리말은 뺀다: 통과한 테스트의 이름에도 `assert` 같은 낱말이 있다. 실패한 테스트의 줄을 다른 오류 줄보다 먼저 고르고, 파일 이름뿐인 줄은 다른 오류 줄이 없을 때만 고른다. 이름을 하나도 고르지 못하면 첫 오류 줄에서 숫자, 경로, 해시를 지운 것이 서명이다. 줄 끝의 걸린 시간은 언제나 같게 만든다.
- 새 기준의 red 확인은 이름을 쓰지 않는다.

## 모르는 것과 한계

- 이름에 포트 같은 짧은 무작위 숫자가 든 테스트는 매번 다른 서명이 되어 `maxSameFailure`에 이르지 않는다.
- 실수 기록에서 한쪽만 파일과 묶음을 모르면 묶음과 파일 없이 테스트 이름만 견준다. 출력에서 고른 이름이 여럿이고 하나가 검사와 같으면 나머지도 따로 적지 않는다. 결과와 보고서에는 모두 나온다.
- 사람이 같은 폴더에서 Gradle을 동시에 돌리면 그 결과가 섞일 수 있다.
- 출력을 삼키는 명령(`| grep -q`)은 이름이 없고, 출력 없는 실패로 센다([0016](../../adr/0016-no-output-failure-counted-apart.md)).

왜 이렇게 했나: [0064](../../adr/0064-failure-signature-from-test-reports.md), [결정](../decisions/verify.md). 서명으로 무엇을 세는지는 [완료 판정](verify.md)에 있다.

원본: `product/features/exact-test-names/`, `product/features/failure-signature/`의 기획서와 검토 기록(커밋 4c45bbb2)
