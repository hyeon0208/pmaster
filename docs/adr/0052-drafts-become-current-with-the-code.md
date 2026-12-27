---
description: Read when you wonder why a design draft becomes the current screen through a command on the task's branch, why it needs that task's approval line, or why small features may change a current screen without one.
---
# 0052 새 시안은 작업을 끝낼 때 명령으로 지금 화면이 되고, 코드와 같은 PR로 머지된다

- 날짜: 2026-12-28
- Status: 머지될 때 바뀌는 것은 accepted by hyeonjun. 방법은 accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/design-canvas/` (TASKS.md T-205)

## 맥락

캔버스의 "지금 화면"은 승인하고 코드와 함께 머지된 디자인이다. 새 시안이 언제, 무엇으로 바뀌는지 정해야 했다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 작업 브랜치에서 `apply` 명령, 잊으면 `check:docs`가 실패 | 코드와 같은 PR에 들어가 main에서 함께 바뀜. PR에서 볼 수 있음 | 명령을 한 번 돌려야 함 |
| 머지된 뒤 CI가 바꿈 | 잊을 수 없음 | main에 직접 쓰는 권한이 필요하고, 코드와 다른 때에 바뀜 |
| 캔버스가 `TASKS.md`를 보고 계산 | 바꿀 것이 없음 | 파일로 연 페이지는 다른 파일을 읽지 못함. 시안 파일이 계속 쌓임 |

## 결정

- 작업을 완료로 옮길 때 `node scripts/lib/design-canvas.mjs apply <작업>`을 돌린다.
- 그 작업의 `progress.md`에 디자인 승인 줄이 있어야 바꾼다. 같은 기능의 다른 작업이 받은 승인과, 어느 작업의 것인지 알 수 없는(`task:` 줄이 없는) 승인은 세지 않는다.
- 디자인 단계를 건너뛰는 작은 기능은 승인 없이 지금 화면을 코드에 맞게 고칠 수 있다. 그 화면에 "디자인 승인 없이 고침"이 보이고 PR에도 적는다. 막으면 지금 화면이 실제와 달라진다.

## 결과

- 바꾸는 비용: 명령을 부르는 곳은 `pmx-run`의 마무리와 `check:docs`의 안내뿐이라 작다.
- 한 화면의 새 시안은 하나다. 두 작업이 같은 화면을 고치면 git 충돌로 드러난다.
