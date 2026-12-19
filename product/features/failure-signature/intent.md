# 쌓인 실수 기록 정리와 실패 서명 고침 (failure-signature) intent

- 상태: 자율 작업이 정함 (2026-12-19, 사람 검토 없음)
- 계기: TASKS.md T-029. `scripts/mistakes due`에 23묶음이 쌓임.

## 한 장 요약

- 무엇·누구: pmaster로 일하는 사람과 AI가 `scripts/mistakes due`에서 정말 되풀이된 실수만 본다.
- 성공 기준: ① node 테스트가 실패하면 실수 기록과 STOP 안내에 실패한 테스트 이름이 나온다 ② 검사 줄이 고른 실패가 acceptance 줄로 한 번 더 남지 않는다 ③ 23묶음이 모두 원인·근거와 함께 정리되어 `due`가 빈다(기록은 git 밖이라 정리 전후 출력과 id별 상태를 progress.md에 남김).

| 항목 | 결정 | 근거 |
|---|---|---|
| root-test-scripts 10건 | 실패 서명 버그로 보고 고침 | 10건의 실제 원인이 서로 다른데 통과한 테스트 줄이 서명이 되어 하나로 묶임 |
| 고치는 방법 | 통과·건너뜀·묶음 줄을 후보에서 빼고, 걸린 시간으로 끝나는 `✖ 이름 (N ms)` 줄을 다른 오류 줄보다 먼저 고름. `✖ 파일 경로 (N ms)`와 시간 없는 ✖ 줄(ESLint 요약, `✖ failing tests:`)은 우선하지 않음 | 줄만 빼면 통과한 테스트가 출력한 오류 글이 골라짐(검토 1). 파일 경로는 지워져 서로 다른 로드 오류가 묶임. 다른 오류 줄이 없어 파일 줄이 골라지면 파일 이름을 남김(1회차 검토) |
| 걸린 시간 | 줄 끝의 시간을 정수·소수 모두 `Nms`로. 서명과 중복 비교가 같은 함수를 씀 | `(12ms)`와 `(1.5ms)`가 다른 서명이었음 |
| 두 번 적힘 | 같은 실패 비교에서 걸린 시간을 뺌 | still-blocked·auto-range 묶음이 검사 줄의 메아리로 따로 생김 |
| STOP | 세는 규칙(ADR 0004)은 그대로. 서명이 정확해질 뿐 | 같은 원인의 연속 실행은 계속 같은 서명 |
| 기록 정리 | 아래 표 | 묶음마다 원인이 다름 |

## 무엇

`scripts/lib/verify/signature.mjs`(서명 줄 고르기)와 `scripts/lib/mistakes.mjs`(dropEchoes). 그 뒤 `scripts/mistakes resolve`로 23묶음을 정리한다.

| 묶음 | 실제 원인 | 상태 | 근거 |
|---|---|---|---|
| red records-cleanup 8, resume-and-list 8 | 뒤처진 로컬 main과 견줘 이미 머지된 기준이 새 항목으로 보임 | already-enforced | PR #48(main에 있음), acceptance verify-origin-base 3항목 |
| auto-guard/still-blocked | 테스트가 자율 작업 세션의 PMX_AUTO_*를 물려받음 | already-enforced | PR #49(main에 있음), acceptance auto-env-tests 2항목. 이 리더 세션에서 통과 |
| adopt-root-package 4 | 사람이 적용할 패치를 기다리던 중·충돌 표시가 남은 중에 돌린 verify | task-only | 되풀이된 실수가 아님. 그 항목들은 지금 통과 |
| review-unify/auto-range | 세 작업의 원인이 모두 다름(충돌 표시, 정규식 안 U+2028, docsLanguage 없는 fixture) | task-only | 원인이 하나가 아니라 새 검사를 만들 대상이 없음 |
| root-test-scripts | 서명 버그 | proposed | 고침이 이 브랜치에 있음. 머지 뒤 resolved로 |

## 왜

서명이 틀리면 서로 다른 실패가 "같은 실패"로 세어져 STOP이 잘못 걸리고, self-correct는 없는 실수를 쫓는다.

## 범위 밖

- due가 아닌 열린 줄(한 작업에서만 난 것)
- 출력을 grep으로 삼켜 서명이 빈 acceptance 명령(승인된 기준이라 바꾸지 않음): TASKS.md T-041
- 머지 뒤 root-test-scripts 10줄을 resolved로 바꾸기: TASKS.md T-040
- acceptance 항목의 서명은 원인이 달라도 테스트 이름이라는 점

## 용어

- 실패 서명: 검사 이름과 첫 오류 줄에서 숫자·경로를 뺀 글. 같은 실패인지 이것으로 센다.

## 결정

- 한 장 요약의 표와 같다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 머지 전에는 이 브랜치가 고친 묶음을 resolved로 적지 않는다 (추정): T-014 검토에서 정한 규칙을 따름
- `scripts/prove-check`는 쓰지 않는다 (추정): 새 검사가 아니라 verify 자신의 버그라, 실패하는 테스트를 먼저 커밋한 red 확인이 증명이 된다

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (실수 기록의 status는 CLI로 open으로 되돌릴 수 없어, 바꾸기 전 사본을 남긴다. 다른 작업의 새 줄을 잃지 않게 복구는 해당 id 줄만 한다)
