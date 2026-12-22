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
| 실패 뒤 따로 한 번 `NODE_OPTIONS`로 reporter를 더해 이름만 얻음 | 판정하는 실행은 그대로 | 최종 실패 때 한 번 더 돎 |
| spec 출력 끝의 "failing tests" 요약만 읽기 | 주입 없음 | 여전히 글 짐작, 출력을 삼키는 명령은 그대로 |

## 결정

- 통과·실패를 정하는 실행(첫 시도와 재시도)은 고치기 전과 똑같이 명령만 돌린다. 환경도 바꾸지 않는다(`scripts/lib/verify/run.mjs` `runWithRetry`). 검토 2회차(bugs-1-r2-1)에서, 판정하는 실행에 `NODE_OPTIONS`를 더하면 결과가 바뀌는 것이 실측되었다. 커버리지 하한은 verify의 모듈까지 세었다. `--import`는 CommonJS require 훅(`-r ts-node/register` 꼴)을 깨뜨렸다. env 파일의 `NODE_OPTIONS`는 환경에 밀렸다. `--permission` 실행은 모듈을 읽지 못했다. 명령이 고른 node 22는 tap 대신 spec을 찍었다. 1회차에 node 버전을 묻던 판정도 함께 없앴다.
- 최종 결과가 `fail`이면(시간 초과가 아닌 실패), 그 명령이 node --test를 돌릴 때 이름을 붙이는 실행을 한 번 더 한다(`nameFailure`). 이 실행의 종료 코드와 출력은 아무것도 정하지 않고, 로그에는 `### naming run (node test report, decides nothing)`으로 남는다. node가 더한 옵션을 거부하면 보고가 비고 전처럼 출력에서 서명을 고른다. 다시 돌리는 일은 없다.
- 이름 붙이는 실행의 `NODE_OPTIONS`(`scripts/lib/verify/node-test.mjs` `testReportOptions`): 명령 글이나 그것이 부르는 npm 스크립트(한 단계, 명령 폴더의 package.json)에 node와 `--test` 낱말이 있으면 더한다. `--test`는 앞뒤가 공백·따옴표·괄호·셸 구분자·`=`·끝인 낱말이다. node는 `NODE_OPTIONS`의 reporter·출력 대상을 명령줄 것 앞에 두고 차례로 짝짓는다.
  - reporter가 없으면: spec→stdout, 자체 reporter→stderr.
  - reporter가 하나이고 출력 대상이 없으면: 자체 reporter→stderr, 그리고 출력 대상 stdout 하나를 더해 명령의 reporter와 짝짓는다(adopt-root-package의 `--test-reporter=tap … | grep -qE` 꼴).
  - 그 밖에는 더하지 않는다.
- 자체 reporter(`node-test-report.mjs`)는 아무것도 내보내지 않고, 실패마다 JSON 한 줄을 `PMX_VERIFY_TEST_REPORT`의 파일(`logs/<이름>.tests.jsonl`)에 덧붙인다. 실패가 없으면 그 파일을 지운다.
  - 파일은 node가 돌린 테스트 파일(`entryFile`)이다. 공용 도우미 파일에서 정의한 테스트도 그 묶음과 함께 남는다.
  - 테스트 실패는 testId·parentId로 묶음 경로를 실패 순간에 만든다(실행기의 파일 단위 테스트와 자식의 테스트가 같은 번호를 쓴다).
  - todo, 하위 테스트 실패(subtestsFailed), 부모 때문에 취소(cancelledByParent)는 뺀다. 훅 실패는 그 묶음으로 남기고, 파일 맨 위의 훅은 `<file hook>`으로 남긴다.
  - 파일 자체의 실패는 종료 코드와 원인 한 줄만 남긴다. 원인은 테스트 뒤 비동기 오류면 `async after "<테스트>": <오류>`, 아니면 진단·stderr의 첫 오류 줄이다. 명령이 일부러 숨긴 출력일 수 있으므로 stderr 전체는 남기지 않는다. 이름·오류·원인에서 비밀로 보이는 것을 가린다: 주소의 비밀번호(사용자 이름이 없거나 `/`가 들어도), Bearer·Basic 값, 이름에 password·secret·token·api_key 같은 말이 든 `키=값`·`키:값`.
- `--require`로 읽히는 `node-test-env.cjs`가 테스트 자식(`NODE_TEST_CONTEXT`)과 `--test` 실행기 자신에서 환경 변수 `NODE_OPTIONS`를 원래 값으로 되돌린다. 테스트가 띄운 중첩 `node --test`(자기 reporter가 있어도)는 그대로 돌고 바깥 보고에 섞이지 않는다. CommonJS라 테스트 파일은 CommonJS 로더와 프로젝트의 require 훅으로 읽힌다(`--import`는 ESM 로더로 바꿈).
- 서명(`signature.mjs` `failureOf`): 보고에 실패가 있으면 테스트 실패가 먼저, 파일 경로 순, 같은 파일에서는 보고 순서의 첫 것. 보고는 판정한 실행보다 나중 실행에서 오므로, 판정한 실행의 출력이 그 테스트(파일 단위 실패는 파일)의 이름을 담을 때만 쓴다. 출력에 읽을 줄이 없으면(숨긴 출력) 보고의 첫 실패를 쓰되 오류 글과 원인은 빼고 이름만 남긴다. 어느 쪽도 아니면 전처럼 출력에서 고른다(검토 3회차 bugs-1-r3-2·r3-3).
  - 테스트: `<종류> <이름>: ✖ <프로젝트 루트 기준 경로> > <묶음> > <테스트>`. 이름의 숫자는 그대로 둔다. 루트 기준이라 하위 폴더의 검사와 `cd`하는 acceptance 명령이 같은 실패를 같은 증상으로 남긴다.
  - 파일: `✖ <파일>: <원인>`. 원인에서만 숫자·경로·해시를 바꾸고, 원인이 없으면 `✖ <파일>`.
  - 이름과 원인의 줄바꿈·제어 문자는 한 칸으로 바꾼다. progress.md의 같은 실패 줄이 기록 두 줄이 되지 않는다.
  - 증상(실수 기록)은 서명 줄에 테스트의 첫 오류 줄을 붙인 것이다. 검사 행과 그 테스트를 돌리는 acceptance 행은 오류 글이 아니라 서명 줄(`echo`)로 견주어 실수 한 줄로 남긴다(오류 글의 임시 경로·포트가 달라도).
  - 보고가 없거나 비면 지금의 글 짐작과 ADR 0016 그대로다.
- 보고 서명은 두 열쇠로도 센다(`looseSignatures`, `looseStreak`). 둘 다 2×`maxSameFailure`번 연달아 나오면 STOP한다(출력 없는 실패와 같은 상한). 정확한 서명은 그대로라 `case 1`과 `case 2`는 따로 센다.
  - loose: 이름의 숫자·경로·해시를 글 짐작 서명처럼 바꾼 것. 실행마다 바뀌는 시드·포트·임시 경로·짧은 해시가 이름에 있어도 STOP을 피하지 못한다. 실수 기록의 종류(class)도 이것이라, 그런 테스트도 실수 한 줄이다. 그 줄은 loose STOP에도 stop으로 표시된다.
  - byName: 실패한 node 테스트의 이름만(같게 바꾼 것). 보고로 고른 서명과 출력의 `✖ 이름 (Nms)`로 고른 서명이 같은 열쇠를 가져, 이름 붙이는 실행에서 불안정한 테스트가 통과해 보고가 비어도 횟수가 이어진다.
- verify 보고는 출력에 읽을 줄이 없는 행(빈 출력이나 npm의 `> 스크립트` 메아리뿐)이 보고로 서명되면 `node test report: <증상> (<보고 파일>)`과 명령이 실패를 찍게 바꾸라는 안내를 적는다.
- 보고는 서명에만 쓴다. 통과·실패, 재시도, 테스트 수 비교는 전처럼 종료 코드와 소스 셈으로 정한다.

## 이유

작업 글이 "두 번째 `--test-reporter`로 기계용 출력"을 정했고, `scripts/pmx-auto decide`의 사용자·기술·위험 의견이 모두 이 방법을 골랐다. 명령 글을 고치면 승인된 기준과 다른 명령을 돌리게 되고, 요약 읽기는 글 짐작을 남긴다. 판정하는 실행에 옵션을 더하는 처음 방식은 검토 두 번에 걸쳐 결과를 바꾸는 경우가 나왔다. 그래서 판정과 이름 붙이기를 나누었다(검토 2회차의 제안, bugs-1-r2-1·r2-11). 판정이 고치기 전과 같은 명령으로만 나므로 node 버전, 커버리지, 로더, 권한 모델과 상관없이 결과가 같다.

## 결과

- 고친 뒤 처음 한 번은 옛 서명(`✖ 이름 (Nms)`)의 STOP 횟수와 실수 기록 묶음이 새 서명으로 이어지지 않는다(T-029·T-041 때와 같음).
- 최종 실패한 node --test 명령은 한 번 더 돈다. 시간이 실패 때만 늘어나고(전체 테스트가 실패하면 세 번째 실행), 부수 효과가 있는 테스트도 한 번 더 돈다. 예: 153초 걸리는 검사가 실패하면 verify가 약 153초 더 걸려, 여러 행이 실패하면 Stop hook의 1200초 한도를 넘을 수 있다(검토 3회차 계산, 실행해 보지 않음; TASKS.md T-060). 보고가 비면 그 실행 출력의 끝 20줄을 로그에 남긴다. 통과·불안정·도구 문제·시간 초과 행에는 이 실행이 없다. 그래서 불안정한 행의 실패 테스트는 이름 붙지 않는다(TASKS.md).
- 이름 붙이는 실행은 결과를 정하지 않으므로, 커버리지 하한이나 require 훅·권한 모델 때문에 거기서 다르게 끝나도 판정은 바뀌지 않는다. 다만 그 실행에서 node가 옵션을 거부하거나 테스트가 다르게 돌면 서명은 출력에서 고른 것이 되거나 다른 실패를 가리킬 수 있다.
- 검사받는 코드는 `PMX_VERIFY_TEST_REPORT`의 파일에 가짜 실패를 쓸 수 있다. 지금도 출력을 꾸밀 수 있는 것과 같은 수준이고, 얻는 것은 STOP을 미루는 것뿐이다(완료 판정은 종료 코드, 그리고 judge·CI가 기준 브랜치 검사로 다시 한다). 보고가 판정에 쓰이게 되면 다시 본다.
- 이름 붙이는 실행 안의 모든 node 프로세스(npm, 빌드 도구)가 `--require` 모듈을 읽지만 테스트 자식·`--test` 실행기가 아니면 아무것도 하지 않는다. node는 실행기의 `NODE_OPTIONS` 플래그를 테스트 자식의 `process.execArgv`에 넘기므로, 테스트가 `process.execArgv`로 띄우는 node에도 그 모듈이 남는다(거기서도 아무것도 하지 않음).
- node 22에서는 묶음이 서명에 없다(`✖ bad.test.mjs > breaks`); node 24·26은 `> group >`을 담는다(검토 3회차 실측, 이 컴퓨터에서는 26만 확인). node 22에서는 한 파일의 서로 다른 묶음에 같은 이름의 테스트가 있으면 한 서명이 된다(고치기 전에도 묶였음). 판정에는 영향이 없다.
- vitest(JSON reporter)와 Gradle(JUnit XML)은 아직 글 짐작이다(TASKS.md T-058). 그때 실행기마다 읽는 부분을 `node-test.mjs`처럼 따로 둔다.
- ADR 0016의 "출력 없는 실패"는 좁아진다: `node --test … | grep -q` 꼴(adopt-root-package 기준, TASKS.md T-057)도 테스트가 실패하면 보고로 이름 붙은 서명을 얻는다. 테스트가 건너뛰어졌거나 없어서 grep만 실패하면 보고가 비어 전처럼 `no output`이다.
- 테스트 안에서 돌리는 verify(이 저장소의 verify 테스트)는 `NODE_TEST_CONTEXT`를 물려받아 되돌리기 모듈이 npm 프로세스에서 이미 동작하므로 글 짐작 길을 탄다. 그래서 main의 기준 node-stop-by-test(`✖ third (`)는 그대로 통과하지만, 실제 실행에서 같은 명령은 `✖ x.test.mjs > third`로 서명된다. 되돌리기 조건을 좁히면 그 승인된 기준이 깨지므로 그대로 둔다.
