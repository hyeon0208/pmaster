---
description: Read when you wonder why the agent may not edit the task list or progress records itself, which commands only a person may run, or how strong an approval line is.
---
# 0059 기록은 명령으로만 바꾸고, 승인 줄은 PR 설명에 보인다

- 날짜: 2026-12-28
- Status: accepted (hyeonjun)
- 기능: `product/features/local-tasks/` (T-240)

## 맥락

기록이 git 밖으로 나가면([0058](0058-task-records-on-this-computer.md)) 누가 승인 줄을 고쳐도 diff에 보이지 않는다. 여러 세션이 한 파일을 함께 고치면 줄이 사라진다.

## 선택지

| | 좋은 점 | 나쁜 점 |
|---|---|---|
| A. 명령으로 덧붙이기만 하고, 직접 고치면 막는다 | 지금과 같은 세기. 사람이 할 일이 늘지 않음 | AI가 명령으로 거짓 승인을 적을 수 있음 |
| B. 질문 창의 답만 승인으로 인정한다 | 거짓 승인을 막음 | 승인마다 창을 거쳐야 하고, 승인을 적는 모든 단계를 고쳐야 함 |

## 결정

- A. `scripts/pmx-task`가 한 번에 하나씩 쓰고, 진행 기록은 더하기만 한다. guard는 AI가 기록 폴더에 쓰는 것과 폴더 위치를 바꾸는 변수를 막는다.
- 사람만: `decided`와 `done`은 guard가, `move --yes`와 `connect`는 명령이 스스로 AI를 막는다. 앞의 둘은 자주 쓰고 작고, 뒤의 둘은 파일을 지우거나 목록을 통째로 바꾼다.
- `scripts/land`와 자율 작업이 승인 줄을 PR 설명에 넣어 사람이 보게 한다.

## 결과

- 승인 줄은 전과 같이 기록이지 증명이 아니다.
- guard는 흔한 명령과 파일 도구만 본다. 스크립트가 스스로 쓰는 것은 보지 못한다.
