---
description: Read when you wonder why the same-failure STOP is counted from .pmaster/evidence results and not from attempts.json or the mistake log, or want to change how it is counted.
---
# 0004 같은 실패 연속 횟수는 verify 증거에서 센다

- 날짜: 2026-12-15
- Status: accepted — 사람 확인 2026-12-16(TASKS.md T-012, `product/features/records-cleanup/intent.md` 변경 이력). 자율 작업이 사람이 확인한 결정 2(실수 기록에서 셈)를 바꾼 안을 사람이 받아들임
- 기능: `product/features/records-cleanup/` (intent 되돌리기 어려운 결정 2를 바꿈)

## 맥락

verify는 같은 실패가 `maxSameFailure`번 연달아 나오면 STOP을 알린다. 횟수는 `.pmaster/state/attempts.json` 하나에 있었고, 같은 폴더에서 verify를 동시에 돌리면 서로 덮어써 횟수가 사라질 수 있었다. 사람은 2026-12-14 intent에서 이 파일을 없애고 "실수 기록(`.pmaster/mistakes.jsonl`)에서 센다"고 정했다. 그런데 실수 기록은 일부러 red 단계(새 기준의 실패가 정상), In Progress 작업이 하나가 아닐 때, 판정자·CI에서는 줄을 쓰지 않는다. 기존 테스트는 이 경우에도 STOP이 나와야 하고 red 단계 첫 실행 뒤 실수 기록이 0줄이어야 한다고 확인한다(intent 성공 기준 2).

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| verify가 실행마다 남기는 `result.json`(증거)에서 거슬러 셈 | 새 파일이 없다. 실행마다 자기 폴더에 써서 동시 실행에도 횟수가 사라지지 않는다. red 단계·작업 없음에서도 센다 | intent 문구와 다르다. 증거를 지우면 횟수가 사라진다 |
| 실수 기록에 연속 칸과 실행 줄 | intent 문구 그대로 | red 단계·작업 없음에서도 줄을 써야 해서 실수 기록의 뜻과 기존 테스트가 바뀐다. 판정자·CI에서는 세지 못한다 |
| 지금처럼 파일 | 바꿀 것이 없다 | intent에 어긋나고 동시 실행 문제가 남는다 |

## 결정

- 같은 기능의 이전 실행 `result.json`을 최근 것부터 거슬러, 그 실패 서명이 연달아 나온 횟수를 센다. VERIFIED 실행에서 끊고, 마지막 VERIFIED 뒤(같은 브랜치·merge-base) 어느 실행보다 통과 항목이 많은 실행에서 다시 시작한다(예전 규칙 그대로). 읽지 못하는 `result.json`은 건너뛴다.
- 증거 정리는 기능마다 최근 max(5, `maxSameFailure`)개와 마지막 통과를 남겨 셀 수 있게 한다.
- 횟수 근거가 보호된 `.pmaster/state/`에서 보호되지 않던 `.pmaster/evidence/`로 옮겨 가므로, guard가 `.pmaster/evidence`, 기능 폴더, 실행 폴더에 쓰기·복사·링크·옮기기·풀기·지우기를 막는다. 화면 사진을 넣는 `*-drive` 폴더는 그대로 쓸 수 있다.
- 횟수는 verify가 이름 붙인 실행 폴더(`YYYYMMDD-HHMMSS-mmm-<4자>`)의 실제 폴더·실제 파일만 읽는다. 복사·링크·이름 바꾼 폴더는 실행이 아니다(1회차 검토의 치명적 지적: 가짜 VERIFIED 폴더를 넣어 STOP을 피할 수 있었음).
- 증거 정리는 실행과 그 밖의 폴더를 따로 세고, 아직 도는 verify(실행 폴더의 `verify.pid`가 살아 있음)의 폴더는 지우지 않는다.
- 옛 `attempts.json`은 verify가 지운다.

## 이유

intent의 성공 기준 2(기존 테스트 그대로)와 3(동시 실행)을 실수 기록으로는 함께 지킬 수 없다. 증거는 verify 자신이 실행마다 남기는 실패 기록이라 intent가 바란 "상태 파일 없이 verify의 기록에서 센다"에 가장 가깝다. `scripts/pmx-auto decide`의 사용자·기술·위험 의견 모두 이 안을 골랐다.

## 결과

- STOP 횟수는 기능(`--feature`, 없으면 `_run`)마다 따로 센다. 예전에는 폴더 하나에 한 벌이었다.
- ~~사람이 증거를 지우면(guard를 거치지 않는 방법으로) 횟수도 처음부터 다시 센다.~~ 2026-12-17(T-013, `product/features/records-cleanup-fixes/`, 자율 작업이 정함, 사람 검토 전): 실행마다 result.json에 서명별 횟수(`streak`)를 적고, 다음 실행은 max(남은 실행을 거슬러 센 값, 직전 실행의 `streak` + 1)로 센다. 앞선 실행 폴더가 지워져도 횟수가 줄지 않고, 직전 result.json의 값을 낮춰도 거슬러 센 값 아래로 내려가지 않는다. 근거는 그대로 증거다. 가장 최근 실행까지 지우면 남은 실행에서 다시 센다.
- 2026-12-19(T-029, `product/features/failure-signature/`, 자율 작업이 정함, 사람 검토 전): 세는 규칙은 그대로 두고, 세는 서명이 통과한 테스트 줄(`✔ …`)이 아니라 실패한 테스트 줄(`✖ 이름`)에서 나오게 고침. 이름이 다른 node 테스트 실패는 더 이상 같은 실패로 세지 않고, 테스트 밖에서 실패한 파일(종료 코드, 강제 종료)은 파일 이름으로 나눈다. 숫자만 다른 이름은 전처럼 같은 실패다. 고친 뒤 처음 한 번은 옛 서명의 STOP 횟수가 이어지지 않는다. 실수 기록의 옛 줄(`(N.Nms)`)은 새 줄(`(Nms)`)과 같은 실수로 이어서 센다.
- 2026-12-22(T-041, `product/features/no-output-failure/`, 자율 작업이 정함, 사람 검토 전): 세는 방법은 그대로 두고, 출력 없는 실패는 서명 `<이름>: no output`으로 세어 2×`maxSameFailure`에서 STOP하고 실수 기록에 넣지 않는다. 증거 정리는 그대로라, `maxSameFailure`가 4 이상이면 그 상한은 남은 실행이 아니라 저장된 횟수(`streak`)로 닿는다. ADR 0016.
- 2026-12-22(T-044, `product/features/structured-test-report/`, 자율 작업이 정함, 사람 검토 전): 세는 방법은 그대로 두고, `node --test` 실패의 서명을 출력이 아니라 verify가 붙인 node reporter의 보고로 만든다(`✖ <파일> > <묶음> > <테스트>`, 파일 단위 실패는 `✖ <파일>: <원인>`). 고친 뒤 처음 한 번은 옛 서명의 STOP 횟수가 이어지지 않는다. 이름에 숫자가 든 서명은 숫자를 뺀 이름으로도 세어(`looseStreak`) 2×`maxSameFailure`에서 STOP한다. ADR 0017.
