---
description: verify가 실패한 테스트의 이름을 테스트 도구의 보고서에서 읽는 법: 도구마다 받는 곳, 실패 서명, 믿지 않는 입력으로 다루는 규칙
paths:
  - scripts/lib/verify/test-reports.mjs
  - scripts/lib/verify/suite-report.mjs
  - scripts/lib/verify/signature.mjs
---
# 실패한 테스트의 이름

`scripts/verify`는 실패한 테스트를 `파일(클래스) > 묶음 > 이름`으로 적는다. 이름은 테스트 도구가 기계가 읽게 쓴 보고서에서 읽고, 보고서가 없을 때만 출력에서 고른다. 고른 이름은 보고서의 `failed tests`, `result.json`의 `failed`, 실패 서명, 실수 기록에 쓰인다.

## 흐름

```mermaid
flowchart LR
  R["run.mjs: 명령 한 번"] -->|"PMX_TEST_REPORTS=빈 폴더"| T["테스트 도구"]
  T --> N["node: suite-report.mjs의 *.jsonl"]
  T --> X["vitest, Playwright: JUnit XML"]
  T --> G["Gradle: build/test-results"]
  N --> F["test-reports.mjs: 실패한 테스트"]
  X --> F
  G --> F
  F --> S["signature.mjs: 실패 서명"]
  O["출력"] -.->|"보고서에 실패가 없을 때"| S
```

| 도구 | 보고서를 받는 법 |
|---|---|
| node | `test:scripts`는 `suite-report.mjs`를 스스로 적는다. 옵션과 파일만 있는 `node --test …` 완료 기준에는 verify가 붙인다(`withReporter`). 다른 꼴의 명령은 그대로 돌린다 |
| vitest, Playwright | 설정이 `PMX_TEST_REPORTS`가 있을 때 JUnit 보고서를 더한다. 연결한 프로젝트는 스스로 더한다 |
| Gradle | `build/test-results/*/TEST-*.xml` 가운데 이 명령이 시작한 뒤에 쓰인 것. 명령을 돌린 폴더와 그 아래 두 단계까지 찾는다. verify가 Gradle 명령 둘을 동시에 돌렸으면 읽지 않는다 |
| CI의 네 부분 | 부분마다 `part-<n>.reports/`를 함께 올리고 `suite-parts.mjs`가 읽은 뒤 지운다. 함께 올리는 로그에 없는 글은 들어 있지 않다 |
| 그 밖 | JUnit XML을 그 폴더에 바로 쓰면 읽는다. 없으면 출력에서 고른다. TAP의 `not ok` 줄은 보고서의 이름처럼 다룬다(숫자를 남기고, 읽지 못한 파일은 원인도 넣음) |

## 규칙

- 보고서는 이름에만 쓴다. 통과와 실패는 종료 코드가 정한다. 리포터 안의 오류는 삼켜서 종료 코드를 바꾸지 않는다.
- 보고서는 테스트 코드가 쓰는 글이다. 폴더는 명령마다 새로 만들고, 보통 파일만 읽고, 크기와 개수를 제한하고, DOCTYPE이 있거나 끝이 잘린 XML은 읽지 않는다. 읽는 정규식은 글이 길어도 걸리는 시간이 길이에 비례해야 한다. 이름은 한 줄로 만든다. 서명이 progress.md에 적히고 다른 검사가 그 파일의 줄을 읽기 때문이다.
- 보고서는 읽은 뒤 늘 지운다. CI가 증거 폴더를 올리는데, XML에는 화면에 없던 출력이 들 수 있다.
- 리포터는 변수를 읽은 뒤 환경에서 지운다. 테스트가 띄운 프로세스가 같은 폴더에 쓰지 못하게 하려는 것이다.
- 서명은 이름순 첫 실패 테스트 하나다. 숫자는 남기고, 실행마다 달라지는 것(UUID, 긴 16진수, 날짜와 시각, 임시 경로)만 지운다. 파일이 테스트 밖에서 실패했으면 원인도 넣는다.

## 모르는 것과 한계

- 이름에 포트 같은 짧은 무작위 숫자가 든 테스트는 매번 다른 서명이 되어 `maxSameFailure`에 이르지 않는다.
- 실수 기록에서 한쪽에만 보고서가 있으면 묶음과 파일 없이 테스트 이름만 견준다.
- 사람이 같은 폴더에서 Gradle을 동시에 돌리면 그 결과가 섞일 수 있다.
- 출력을 삼키는 명령(`| grep -q`)은 이름이 없고, 출력 없는 실패로 센다([0016](../../adr/0016-no-output-failure-counted-apart.md)).

왜 이렇게 했나: [0064](../../adr/0064-failure-signature-from-test-reports.md). 바탕: `product/features/exact-test-names/`.
