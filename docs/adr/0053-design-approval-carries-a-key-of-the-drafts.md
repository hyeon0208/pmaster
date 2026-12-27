---
description: Read when you wonder why screen code is blocked until the design is approved, why the approval line has a key of the drafts, or why autonomous work approves its own design.
---
# 0053 디자인을 승인하기 전에는 화면 코드를 막고, 승인 줄에 시안의 지문을 적는다

- 날짜: 2026-12-28
- Status: 승인 전에 막는 것, 바뀌면 다시 승인받는 것, 건너뛰는 작업은 사용자 요청. 방법은 accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/design-gate/` (TASKS.md T-206)

## 맥락

디자인을 승인하기 전에 화면 코드를 고쳐도 아무것도 막지 않았다. 승인한 뒤 시안이 바뀌어도 알 수 없었다.

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 언제 막나 | 기능 작업이 화면 앱의 파일을 고치려 할 때, 승인도 생략 줄도 없으면 | 승인을 기다리는 시안이 있을 때만: 시안을 그리지 않으면 지나감. 파일 종류로 고르기: 스택마다 목록이 다름 |
| 바뀐 것을 아는 법 | 승인 줄의 지문을 지금 시안과 견줌. 판정 줄의 `content:<해시>`와 같은 방법 | 상태 파일: git에 남지 않아 다른 세션이 모름. git 커밋: 승인할 때 커밋하지 않은 시안이 많음 |
| 지문이 없는 승인 줄 | 캔버스의 새 시안에는 받지 않음 | 받음: 적지 않는 것으로 피할 수 있음 |
| 자율 작업의 디자인 | 리더가 승인하고 PR에 밝힘 | 멈추고 사람에게 넘김: 화면이 있는 자율 작업이 모두 멈춤 |

## 결정

- 화면 역할이 있는 앱의 폴더 전체를 막고 디자인 폴더는 연다. 보이는 것이 바뀌지 않는 작업은 `- <date> design: <까닭>` 한 줄로 연다.
- `node scripts/lib/design-canvas.mjs key <작업>`이 지금 시안의 승인 줄을 보여 준다. 사람에게 보여 줄 때 만들고, 승인받은 뒤에 적는다.
- hook과 상태의 단계가 함수 하나(`designGap`)로 판단한다.

## 결과

- 업데이트할 때 진행 중이던 화면 작업은 한 번 막히고, 시안을 다시 승인받는다.
- 막는 것은 agent의 파일 도구와 셸 리디렉션뿐이다. 승인 줄은 기록이지 증명이 아니다.
- 바꾸는 비용: 막는 규칙은 `plan-gate.mjs`와 `designGap`에만 있어 작다.
