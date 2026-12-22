---
description: Read when you wonder why verify adds a node test reporter through NODE_OPTIONS, why a node test failure is signed "✖ <file> > <group> > <test>", what the report in logs/<name>.tests.jsonl is for, or want to read another runner's machine output.
---
# 0017 node 테스트 실패는 node가 낸 보고로 서명한다

- 날짜: 2026-12-22
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/structured-test-report/` (TASKS.md T-044). ADR 0004의 세는 방법과 ADR 0016의 출력 없는 실패 규칙은 그대로 두고, `node --test` 실패의 서명을 만드는 곳만 바꾼다.

## 맥락

verify는 실패 서명으로 같은 실패가 연달아 몇 번 났는지 세어 STOP을 알리고, 실수 기록의 종류로도 쓴다. 지금까지 서명은 사람이 읽는 출력에서 정규식으로 고른 "첫 오류 줄"이었다. 통과한 테스트가 찍은 `✖ …` 글, 이름에 오류 낱말이 든 테스트에 흔들렸고(T-029), 테스트가 끝난 뒤 생긴 비동기 오류는 원인이 `ℹ` 줄에만 있어 파일 이름만 남았으며, 출력을 `grep -q`로 삼키는 명령은 원인을 전혀 알 수 없었다(T-041). node는 실패를 파일·테스트 id·부모 id·오류로 알려 주는 reporter 이벤트를 낸다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 명령 글을 고쳐 `--test-reporter`를 붙임 | 직접적 | 승인된 verify 명령과 다른 것을 돌림, npm 스크립트 안은 못 고침 |
| `NODE_OPTIONS`로 reporter를 더함 | 명령 글 그대로, npm 스크립트 안의 `node --test`에도 닿음 | node가 reporter와 출력 대상의 개수가 다르면 시작 때 실패, 중첩 `node --test`가 물려받음 |
| spec 출력 끝의 "failing tests" 요약만 읽기 | 주입 없음 | 여전히 글 짐작, 출력을 삼키는 명령은 그대로 |

## 결정

- 명령 글이나 그것이 부르는 npm 스크립트(한 단계, 명령 폴더의 package.json)에 `--test` 낱말이 있고, 그 명령 폴더에서 `node`가 23 이상이면(`node -p process.versions.node`로 폴더·PATH마다 한 번 물음) `NODE_OPTIONS`에 더한다(`scripts/lib/verify/run.mjs` `testReportOptions`, `nodeMajor`). node 22 이하이거나 버전을 모르면 아무것도 더하지 않고 전처럼 출력을 읽는다: 22 이하는 stdout이 터미널이 아닐 때 기본 reporter가 tap이라(nodejs.org/docs/latest-v22.x/api/test.html "When stdout is a TTY, the spec reporter is used by default. Otherwise, the tap reporter is used by default.") spec을 대신 세우면 그 TAP을 grep하는 명령의 결과가 바뀐다. 23부터는 spec이 기본이다. node는 `NODE_OPTIONS`의 reporter·출력 대상을 명령줄 것 앞에 두고 차례로 짝짓는다.
  - 명령과 `NODE_OPTIONS`에 reporter가 없으면: spec→stdout(node 23 이상의 기본과 같은 출력), 자체 reporter→stderr.
  - reporter가 하나이고 출력 대상이 없으면: 자체 reporter→stderr, 그리고 출력 대상 stdout 하나를 더해 명령의 reporter와 짝짓는다(adopt-root-package의 `--test-reporter=tap … | grep -qE` 꼴).
  - 그 밖에는 더하지 않는다.
- 자체 reporter(`node-test-report.mjs`)는 아무것도 내보내지 않고, 실패마다 JSON 한 줄을 `PMX_VERIFY_TEST_REPORT`의 파일(`logs/<이름>.tests.jsonl`, 다시 돈 시도는 `.tests.2.jsonl`)에 덧붙인다. 테스트 실패는 testId·parentId로 묶음 경로를 실패 순간에 만든다(실행기의 파일 단위 테스트와 자식의 테스트가 같은 번호를 쓴다). todo, 하위 테스트 실패(subtestsFailed), 부모 때문에 취소(cancelledByParent)는 빼고 훅 실패는 그 묶음으로 남긴다. 파일 자체의 실패는 종료 코드와 그 파일의 진단·stderr를 남긴다.
- `--import`로 읽히는 `node-test-env.mjs`가 테스트 자식(`NODE_TEST_CONTEXT`)과 `--test` 실행기 자신에서 환경 변수 `NODE_OPTIONS`를 원래 값으로 되돌린다. node는 실행기의 `NODE_OPTIONS` 플래그를 테스트 자식의 `process.execArgv`에 넘기므로, 테스트가 `process.execArgv`로 띄우는 node에는 `--import=<node-test-env.mjs>`가 남는다(그 프로세스에서는 아무것도 하지 않음). 테스트가 띄운 중첩 `node --test`(자기 reporter가 있어도)는 그대로 돌고 바깥 보고에 섞이지 않는다.
- 더한 시도가 node의 시작 오류(개수 불일치, NODE_OPTIONS에 허용되지 않음, 모르는 옵션)로 실패하고 보고가 비었으면 그 시도를 버리고 더하지 않고 다시 돌린다. 이후 시도에도 더하지 않는다. 재시도 횟수에는 넣지 않고 로그 첫 줄에 적는다.
- 실패가 없는 보고 파일은 지운다. 증거에는 실패를 담은 보고만 남는다.
- 서명(`signature.mjs` `failureOf`): 보고에 실패가 있으면 테스트 실패가 먼저, 파일 경로 순, 같은 파일에서는 보고 순서의 첫 것.
  - 테스트: `<종류> <이름>: ✖ <명령 폴더 기준 경로> > <묶음> > <테스트>`. 이름의 숫자는 그대로 둔다.
  - 파일: `✖ <파일>: <원인>`. 원인은 테스트 뒤 비동기 오류면 `async after "<테스트>": <오류>`, 아니면 진단·stderr의 첫 오류 줄이고, 원인에서만 숫자·경로·해시를 바꾼다. 원인이 없으면 `✖ <파일>`.
  - 증상(실수 기록)은 서명 줄에 테스트의 첫 오류 줄을 붙인 것.
  - 보고가 없거나 비면 지금의 글 짐작과 ADR 0016 그대로.
- 보고는 서명에만 쓴다. 통과·실패, 재시도, 테스트 수 비교는 전처럼 종료 코드와 소스 셈으로 정한다.

## 이유

작업 글이 "두 번째 `--test-reporter`로 기계용 출력"을 정했고, `scripts/pmx-auto decide`의 사용자·기술·위험 의견이 모두 이 방법을 골랐다. 명령 글을 고치면 승인된 기준과 다른 명령을 돌리게 되고, 요약 읽기는 글 짐작을 남긴다. 개수 맞추기·되돌리기·시작 오류 때 다시 돌리기로 명령을 깨뜨리지 않는 것은 측정과 기준 `report-leaves-commands-alone`이 확인한다.

## 결과

- 고친 뒤 처음 한 번은 옛 서명(`✖ 이름 (Nms)`)의 STOP 횟수와 실수 기록 묶음이 새 서명으로 이어지지 않는다(T-029·T-041 때와 같음).
- 검사받는 코드는 `PMX_VERIFY_TEST_REPORT`의 파일에 가짜 실패를 쓸 수 있다. 지금도 출력을 꾸밀 수 있는 것과 같은 수준이고, 얻는 것은 STOP을 미루는 것뿐이다(완료 판정은 종료 코드, 그리고 judge·CI가 기준 브랜치 검사로 다시 한다). 보고가 판정에 쓰이게 되면 다시 본다.
- 명령 안의 모든 node 프로세스(npm, 빌드 도구)가 `--import` 모듈을 읽지만 테스트 자식·`--test` 실행기가 아니면 아무것도 하지 않는다.
- 스크립트가 다시 부르는 스크립트 안의 reporter는 보지 못하고, 부딪히면 명령 전체가 보고 없이 한 번 더 돈다. 부딪힘이 명령 앞부분이면 시작 오류라 빠르지만, `node --test unit/ && npm run inner`처럼 앞의 테스트가 다 돈 뒤 안쪽에서 부딪히면 시간과 부수 효과가 두 배가 되고, 그 뒤 진짜로 실패하면 보통 재시도까지 세 번 돈다. "테스트가 하나도 시작하지 않았을 때만 다시"로 좁히면 승인된 기준 report-leaves-commands-alone의 4단계(그 꼴에서 통과)가 깨지므로 이 비용을 받아들인다.
- node 22 이하 프로젝트(연결 프로젝트의 `.nvmrc`가 22인 경우)는 이 변경의 이득이 없다: 전처럼 출력에서 서명을 고른다. node 23~25에 testId·parentId가 없으면 묶음 없이 테스트 이름만 남는다(26에서만 확인함).
- vitest(JSON reporter)와 Gradle(JUnit XML)은 아직 글 짐작이다(TASKS.md).
- ADR 0016의 "출력 없는 실패"는 좁아진다: `node --test … | grep -q` 꼴(adopt-root-package 기준, TASKS.md T-057)도 테스트가 실패하면 보고로 이름 붙은 서명을 얻는다. 테스트가 건너뛰어졌거나 없어서 grep만 실패하면 보고가 비어 전처럼 `no output`이다. verify 보고는 그런 행에 출력 대신 `node test report: <증상>`을 적는다.
- 테스트 안에서 돌리는 verify(이 저장소의 verify 테스트)는 `NODE_TEST_CONTEXT`를 물려받아 되돌리기 모듈이 npm 프로세스에서 이미 동작하므로 글 짐작 길을 탄다. 그래서 main의 기준 node-stop-by-test(`✖ third (`)는 그대로 통과하지만, 실제 실행에서 같은 명령은 `✖ x.test.mjs > third`로 서명된다. 되돌리기 조건을 좁히면 그 승인된 기준이 깨지므로 그대로 둔다.
