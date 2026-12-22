---
description: Read when you wonder why a failure that prints nothing has the signature "<name>: no output", stops only at twice maxSameFailure and makes no mistake-log line, or want to change how such failures are counted.
---
# 0016 출력 없는 실패는 따로, 두 배 상한으로 센다

- 날짜: 2026-12-22
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/no-output-failure/` (TASKS.md T-041). ADR 0004의 세는 방법은 그대로 두고, 세는 서명과 상한만 더한다.

## 맥락

verify는 실패의 서명(이름과 첫 오류 줄)이 `maxSameFailure`번 연달아 나오면 STOP을 알리고, 서명을 실수 기록의 종류로도 쓴다. `sh -c 'node --test … | grep -qE …'` 꼴의 acceptance 명령은 테스트가 실패하든 파일이 로드되지 않든 종료 코드 1에 출력이 없다(측정). npm 스크립트가 `exit 1`로 끝나는 검사도 메아리 줄(`> …`)뿐이라 서명이 비었다. 그래서 원인이 다른 실패가 같은 실패로 세어져 3번째에 STOP이 걸렸고, 실수 기록에서는 다른 작업의 빈 서명 줄끼리 한 묶음이 되었다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 세지 않음 | 단순. 같은지 모르는 것을 같다고 하지 않음 | 출력을 삼키는 기준으로 STOP을 피할 수 있음 |
| 따로 세고 상한 2×`maxSameFailure` | 너무 일찍 멈추지 않으면서 STOP을 피하는 길이 없음 | 서명마다 상한이 달라짐 |
| 지금처럼(종료 코드만 더함) | 바꿀 것이 적음 | `grep -q`는 늘 1이라 문제가 그대로 |

## 결정

- 출력과 verify의 이유 글(예: "failed, and the rerun timed out …")에 서명을 만들 줄이 없는 실패를 "출력 없는 실패"로 본다(`scripts/lib/verify/signature.mjs` `failureOf`). 이유 글이 있으면 그것으로 보통 서명을 만든다. fail·inconclusive·flaky 모두 같다.
- 서명은 `<종류> <이름>: no output`. 종료 코드는 넣지 않는다(종료 코드를 바꿔 횟수를 되돌릴 수 있음). 보고에만 `printed nothing (exit N)`으로 적는다.
- 이 서명의 STOP 상한은 2×`maxSameFailure`. 새 설정 키는 없다.
- 실수 기록에 줄을 만들지 않는다(STOP이 나도). STOP은 증거에서 세고 progress.md에 남는다.
- 새 기준에서 출력을 삼키는 명령을 막지 않는다. verify 보고와 `product/README.md`가 실패 때 출력이 남게 쓰라고 안내한다.

## 이유

`scripts/pmx-auto decide`의 사용자·기술·위험 의견이 모두 "따로 세고 두 배"를 골랐다. 원인 모를 되풀이도 결국 사람에게 가야 하고, ADR 0004는 STOP을 피하는 길을 치명적인 문제로 다뤄 왔다. 셸 명령을 정규식으로 막는 검사는 `| grep -E`, `2>&1 >/dev/null` 같은 다른 꼴로 쉽게 빠져나가 거짓 안심만 준다.

## 결과

- 증거 정리는 그대로 기능마다 최근 max(5, `maxSameFailure`)개를 남긴다(records-cleanup의 승인된 기준 evidence-pruned가 그 수를 확인함). 기본값 3에서는 남은 실행 5개와 지금 실행으로 6번까지 거슬러 셀 수 있지만, `maxSameFailure`가 4 이상이면 두 배 상한에는 직전 실행이 적은 횟수(`streak` + 1)로만 닿는다. 그래서 그때는 ADR 0004의 "직전 횟수를 낮춰도 남은 실행으로 센 값 아래로 내려가지 않음"이 출력 없는 실패의 상한까지는 지켜지지 않는다. 바꾸려면 그 기준을 사람이 바꿔야 한다.
- 고친 뒤 처음 한 번은 옛 빈 서명(`<이름>: `)의 횟수가 새 서명으로 이어지지 않는다.
- main의 adopt-root-package 기준 5개(`grep -q`)는 그대로라 그 항목들은 6번째에 STOP한다. 출력이 남는 꼴로 바꾸는 일은 사람 결정 작업으로 TASKS.md에 남겼다.
- 바꿀 조건: 출력 없는 실패가 여러 작업에서 되풀이되면 "출력을 삼키는 명령 꼴" 자체를 실수 종류로 기록하거나 흔한 꼴을 막는 검사를 `pmx-correct`로 증명해 넣는다.
