# 기계용 테스트 보고로 실패 서명 만들기 (structured-test-report) intent

- 상태: 자율 작업이 정함 (2026-12-22, 사람 검토 없음)
- 계기: TASKS.md T-044 (T-029 검토 bugs-1의 7번 지적에서 남김, T-041과 함께 볼 것)

## 한 장 요약

- 무엇·누구: pmaster로 일하는 사람과 AI가, `node --test`로 도는 검사·기준이 실패하면 사람이 읽는 출력에서 정규식으로 짐작한 줄이 아니라 node가 내는 실패 기록(파일, 묶음 > 테스트 이름)으로 같은 실패를 센다. 테스트가 끝난 뒤 생긴 비동기 오류와 로드되지 않는 파일은 파일 이름과 원인이 함께 남는다.
- 성공 기준: ① 자기 reporter를 지정하지 않은 `node --test` 명령(직접, 또는 `npm run`/`npm test`가 부르는 스크립트)의 실패 서명이 `✖ <파일> > <묶음> > <테스트>`이고, 통과한 테스트가 찍은 글에 흔들리지 않는다 ② 파일 단위 실패는 `✖ <파일>: <원인>`(테스트 뒤 비동기 오류는 테스트 이름과 그 오류, 로드 실패는 그 파일의 오류 줄) ③ 출력을 `grep -q`로 삼키는 `node --test` 명령도(자기 reporter 하나를 출력 대상 없이 지정한 꼴 포함) 보고로 서명을 만든다(출력 없는 실패가 아님) ④ 명령의 사람이 읽는 출력, 자기 reporter를 지정한 명령의 출력과 결과, 테스트 안에서 띄운 중첩 `node --test`는 그대로다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| 판정과 이름 붙이기 (검토 2회차 bugs-1-r2-1로 바꿈) | 통과·실패를 정하는 첫 시도와 재시도는 고치기 전과 똑같이 명령만 돌림. 최종 `fail`이면 node --test 명령을 한 번 더, 아래 방법으로 보고를 붙여 돌리고 그 실행은 이름만 얻음(종료 코드·출력 무시). 아래 행의 "부딪힘 때 다시 돌림"과 node 버전 판정은 없앰. 되돌리기 모듈은 `--require`로 읽는 `node-test-env.cjs` | 판정 실행에 옵션을 더하면 커버리지 하한, require 훅, env 파일, 권한 모델, 명령이 고른 node에서 결과가 바뀜(검토 실측). ADR 0017 |
| 보고를 받는 방법 | 이름 붙이는 실행에만 `NODE_OPTIONS`로 `--require <node-test-env.cjs> --test-reporter=spec --test-reporter-destination=stdout --test-reporter=<자체 reporter> --test-reporter-destination=stderr`를 더함. 자체 reporter는 아무것도 내보내지 않고 `PMX_VERIFY_TEST_REPORT`가 가리키는 증거 파일(`logs/<이름>.tests.jsonl`)에 직접 씀 | 명령 글을 고치지 않음(승인된 verify 명령을 그대로 돌림). 측정 결과(progress.md) |
| 언제 더하나 | 명령 글과 그것이 부르는 npm 스크립트(한 단계)에 `--test` 낱말이 있을 때. 그 글과 지금 `NODE_OPTIONS`에서 `--test-reporter`가 없으면 위의 넷(spec·자체)을, 하나이고 `--test-reporter-destination`이 없으면 `--test-reporter=<자체> --test-reporter-destination=stderr --test-reporter-destination=stdout`(명령의 reporter가 stdout과 짝)을, 그 밖에는 더하지 않음 | node는 NODE_OPTIONS의 값을 명령줄 앞에 두고 reporter와 출력 대상을 차례로 짝지음, 개수가 다르면 바로 실패함(측정). 하나짜리 꼴은 adopt-root-package 기준(`--test-reporter=tap … \| grep -qE`)과 같음. 다른 실행기(gradle, vitest)에는 아무것도 바꾸지 않음 |
| 안 보이는 곳의 reporter와 부딪힘 | (검토 2회차로 없앰) 이름 붙이는 실행에서 node가 옵션을 거부하면 보고가 비고 출력에서 서명을 고름. 다시 돌리지 않음 | 판정에 쓰이지 않는 실행이라 거부되어도 결과가 바뀌지 않음 |
| 묶음 경로 | 실패 이벤트가 올 때 그 파일의 testId·parentId를 거슬러 이름을 모음(끝에 모으지 않음) | 실행기의 파일 단위 testId와 자식 프로세스의 testId가 같은 번호를 씀(측정), 나중 이벤트가 덮음 |
| 중첩 실행 | `--require`로 읽는 `node-test-env.cjs`가 테스트 자식(`NODE_TEST_CONTEXT`가 있음)과 `--test` 실행기 자신(`--test-isolation=none`)에서 `NODE_OPTIONS`만 원래 값으로 되돌림. 되돌리기 모듈과 reporter는 어떤 오류도 밖으로 던지지 않음 | 테스트가 띄운 `node --test --test-reporter=spec`이 깨지지 않고, 중첩 실패가 바깥 보고에 섞이지 않음(측정). CommonJS라 require 훅이 그대로 |
| 서명 모양 | 테스트 실패: `<종류> <이름>: ✖ <프로젝트 루트 기준 파일 경로> > <묶음> > <테스트>`. 이름의 숫자는 그대로 둠. 파일 단위 실패: `<종류> <이름>: ✖ <파일>: <원인>`(원인만 숫자·경로·해시를 지금처럼 바꿈), 원인이 없으면 `✖ <파일>`. 판정한 실행의 출력이 그 이름을 담거나 읽을 줄이 없을 때만 씀(숨긴 출력이면 오류 글은 뺌). 이름의 숫자·경로·해시를 바꾼 loose와 테스트 이름만의 byName으로도 2×maxSameFailure까지 셈, 실수 기록의 종류는 loose | 같은 테스트는 오류 글이 달라도 같은 실패. 보고의 이름은 정확하므로 `case 1`과 `case 2`를 합치지 않음. 바뀌는 값이 든 이름도 STOP을 피하지 못함(검토 3회차) |
| 여러 실패 중 고르기 | 테스트 실패가 있으면 그중, 없으면 파일 단위 실패. 파일 경로 순, 같은 파일에서는 보고 순서의 첫 것 | 파일이 병렬로 끝나도 실행마다 같은 것을 고름 |
| 무엇을 실패로 보나 | todo, 묶음의 "하위 테스트 실패"(subtestsFailed), 부모 때문에 취소된 테스트(cancelledByParent)는 빼고, 훅 실패(hookFailed)는 그 묶음으로 셈 | 원인이 있는 곳을 이름으로 |
| 증상(실수 기록에 남는 글) | 서명과 같은 줄에 첫 오류 줄을 붙임(`✖ 파일 > 테스트: Error: …`). 검사·acceptance 행의 같은 실패는 서명 줄로 견줌 | self-correct가 원인을 봄. 검사와 acceptance가 같은 테스트를 고르면 같은 증상이라 한 줄로 합쳐짐(T-029 node-echo-once) |
| 보고의 쓰임 | 서명과 증상에만 씀(보고가 비는 예: 테스트 전 lint 실패, 다른 실행기). 통과·실패 판정, 재시도, 테스트 수 비교는 지금처럼 종료 코드와 기존 셈. 보고 파일이 없거나 깨졌거나 실패가 0건이면 지금의 글 짐작(`errorLine`)과 출력 없는 실패 규칙(ADR 0016) 그대로 | decide 조건(기술·위험). 보고는 검사받는 코드가 꾸밀 수 있으므로 판정에 쓰지 않음 |
| 보고 파일 | 이름 붙이는 실행 하나의 것(`logs/<이름>.tests.jsonl`), 실패가 없으면 지움. reporter는 파일에 덧붙여 써서 한 명령 안의 여러 `node --test`가 모두 남음 | 검토 1·2: 서명은 판정한 실행의 출력과 맞을 때만 |
| `--test` 판정 | 공백으로 나눈 낱말이 정확히 `--test`이거나 `--test=`로 시작할 때 | 검토 3: `--test-name-pattern`, `cargo test -- --test-threads`를 잘못 잡지 않음 |
| 보고 파일을 꾸미는 위협 | 받아들이고 ADR에 적음 | 검사받는 코드는 지금도 출력을 꾸밀 수 있고, 얻는 것은 STOP을 미루는 것뿐(완료 판정은 judge·CI가 기준 브랜치 검사로 다시 함). decide 의견 셋 일치 |
| 범위 | node만. vitest(JSON reporter)·Gradle(JUnit XML)은 TASKS.md에 이 작업 바로 다음 새 작업으로 남김 | 작업 글이 node를 예로 듦, 실측 대상도 node. 연결 프로젝트의 기본 스택(vitest·Gradle)은 다음 작업에서. decide 의견 셋 일치 |
| 작업 종류 | 기능(새 기준 4개), 커밋 `feat: failure signatures from a structured test report`(TASKS.md의 `refactor:`에서 바꿈) | 리팩터링은 새 기준을 둘 수 없는데 서명 글·비동기 원인·출력 삼키는 명령 처리가 바뀜. decide 의견 셋 일치 |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

`scripts/lib/verify/run.mjs`(최종 실패 뒤 이름 붙이는 실행), 새 `scripts/lib/verify/node-test.mjs`(붙일지와 옵션, 보고 읽기), 새 `scripts/lib/verify/node-test-report.mjs`(node test reporter: 실패를 JSON 줄로 증거 파일에), 새 `scripts/lib/verify/node-test-env.cjs`(`--require` 모듈: 테스트 자식에서 NODE_OPTIONS 되돌리기), `scripts/lib/mistakes.mjs`(실수 종류와 검사·acceptance 견주기), `scripts/lib/verify/signature.mjs`(`failureOf`가 보고를 먼저 봄), `scripts/lib/verify/checks.mjs`·`main.mjs`(행에 보고를 옮기고 result.json에는 파일 경로만). 문서: 새 ADR, ADR 0004 덧붙임, `docs/configuration.md`의 maxSameFailure 설명, `docs/how-it-works*.md`, CHANGELOG.

## 왜

사람이 읽는 출력에서 정규식으로 "첫 오류 줄"을 고르면 통과한 테스트가 찍은 글, 이름에 오류 낱말이 든 테스트, 색 코드처럼 실패와 상관없는 줄에 흔들린다(T-029에서 서로 다른 실패 10건이 한 실수로 묶임). 테스트 뒤 비동기 오류는 `ℹ` 줄에만 원인이 있어 지금은 파일 이름만 남고, 출력을 삼키는 명령은 원인을 전혀 모른다(T-041). node는 실패를 구조로 알려 주므로 그것을 쓰면 짐작이 필요 없다.

## 범위 밖

- vitest, Gradle, 그 밖의 실행기(글 짐작 그대로, TASKS.md에 남김)
- STOP을 세는 규칙(ADR 0004)과 출력 없는 실패의 상한(ADR 0016): 세는 서명만 바뀜
- red 검사(`red.mjs`)가 따로 돌리는 명령: 서명을 만들지 않으므로 그대로
- 스크립트가 다시 부르는 스크립트 안의 `node --test`(한 단계만 읽음)
- 이름 붙이는 실행 안의 모든 node 프로세스(npm, 빌드 도구 등)가 `--require` 모듈을 읽지만, 테스트 자식·`--test` 실행기가 아니면 아무 일도 하지 않음(측정: npm 프로세스에서 아무것도 바꾸지 않음, progress.md)
- 옛 서명과 새 서명을 이어 주는 변환

## 용어

- 테스트 보고: verify가 `node --test`에 붙인 reporter가 증거 폴더에 남기는 실패 기록(`logs/<이름>.tests.jsonl`).
- 파일 단위 실패: 테스트가 아니라 파일 자체가 실패한 것(로드 실패, 0이 아닌 종료 코드, 테스트 뒤 비동기 오류).

## 결정

- 한 장 요약의 표와 같다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- node의 "failing tests" 요약을 글 짐작에 더하지 않음 (추정): 사용자 의견의 덧붙임이지만 보고가 없을 때는 대개 reporter를 지정한 명령이나 다른 실행기라 효과가 작음. 지금의 글 짐작 그대로
- 고친 뒤 처음 한 번은 옛 글 서명(`✖ 이름 (Nms)`)의 횟수와 실수 기록 묶음이 새 서명으로 이어지지 않음 (추정): T-029·T-041 때와 같음
- node 26보다 낮아 testId·parentId가 없으면 묶음 없이 테스트 이름만 씀 (추정): 저장소 기준이 node 26(.nvmrc)
- 이름 붙이는 실행의 사람이 읽는 출력은 spec(stdout) (추정): 그 실행의 출력은 아무것도 정하지 않으므로 node 버전마다 다른 기본값과 상관없음(검토 2회차로 판정 실행과 나눔)
- 이름에 숫자가 든 보고 서명은 숫자를 뺀 이름으로도 세어 2×maxSameFailure에서 STOP (추정): 실행마다 바뀌는 시드·포트가 이름에 있어도 STOP을 피하지 못함, case 1·case 2의 정확한 서명은 따로(검토 2회차 bugs-1-r2-2)

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (verify 안의 규칙이고 실수 기록 형식은 그대로. result.json의 새 칸: 행마다 `testReport`, 실행마다 `looseSignatures`·`looseStreak`)

승인된 기준 report-leaves-commands-alone의 설명에 남은 "부딪히면 붙이지 않고 다시 돌려"는 검토 2회차 설계 전의 말이다. 결과(통과, 불안정 아님)는 그대로 지켜지고, 기준의 글은 사람만 바꾼다(TASKS.md T-060).
