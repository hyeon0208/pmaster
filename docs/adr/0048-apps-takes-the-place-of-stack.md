---
description: Read when you wonder why workflow.config.json may not have both apps and stack, why an update does not write apps into an older project, or want to add a tool that moves projects to the list.
---
# 0048 앱 목록 `apps`는 `stack`을 대신하고, 옛 프로젝트의 설정은 바꾸지 않는다

- 날짜: 2026-12-27
- Status: accepted by hyeonjun
- 기능: `product/features/app-folders/` (TASKS.md T-188). 방향은 [0045](0045-one-folder-per-deployed-app.md)

## 맥락

앱의 위치, 스택, 역할을 `apps`에 적기로 했다(0045). 이미 만든 프로젝트에는 `stack.backend`와 `stack.frontend`가 있다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| `apps`만. 둘 다 있으면 검사 실패 | 같은 사실이 한 곳에만 있음 | `apps`를 적을 때 `stack`을 지워야 함 |
| `apps`와 `stack`을 함께 | 옛 코드를 고치지 않아도 됨 | 둘이 어긋나면 어느 쪽이 맞는지 모름 |
| 업데이트가 옛 설정을 `apps`로 바꿔 줌 | 모양이 하나로 모임 | 업데이트가 사람의 설정을 고침. 자리를 모르는 앱은 바꿀 수 없음 |

## 결정

- 새 모양은 `apps`만 쓴다. `stack`과 함께 있으면 `check:config`와 `scripts/verify`가 실패하고 `stack`을 지우라고 말한다.
- `apps`가 없으면 `scripts/lib/apps.mjs` 한 곳에서 `stack`과 `frontend/`, `backend/`를 같은 모양의 목록으로 바꿔 읽는다. 검사의 이름과 명령은 전과 같다.
- 업데이트는 `apps`를 넣지 않고, `apps`가 있는 설정에 `stack`을 더하지도 않는다.

## 결과

- 바꾸는 비용: 만들어진 모든 프로젝트의 설정을 고쳐야 한다.
- 옛 설정이 가리키는 앱이 두 폴더에 없으면 "위치 모름"으로 보여 주고 실패시키지 않는다.
- 옛 프로젝트를 옮기는 도구는 필요해지면 더한다.
