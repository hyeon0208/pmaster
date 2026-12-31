---
description: Read when you wonder why pmx-update runs an older release's own planner in a child process, what --dump-plan promises to later releases, or which commits may be run.
---
# 0014 기준 내용은 옛 릴리스의 자기 planner가 낸다

- 날짜: 2026-12-18
- Status: accepted — 자율 작업이 정하고 hyeonjun이 2026-12-31에 확정함(TASKS.md T-036)
- 기능: `product/features/pmx-update-followups/` (TASKS.md T-035 ⑤)

## 맥락

merge와 기록 없는 프로젝트는 "옛 릴리스가 이 프로젝트에 쓴 내용"이 필요하다. 새 버전 코드로 옛 트리를 계획하면, 그 사이에 변환이 바뀐 파일이 틀리게 나와 안 고친 파일이 고를 것이 되고 merge가 거절됐다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 새 버전 코드로 계획(전 방식) | 옛 코드를 안 돌림 | 변환이 바뀌면 틀림 |
| 옛 릴리스의 내부 함수 `managed`를 부름 | 코드가 적음 | 내부 함수 모양이 릴리스 사이의 약속이 됨 |
| 버전 번호가 있는 출력 명령 `--dump-plan` | 안을 바꿔도 안 깨지고, 모르는 버전은 알아봄 | 출력 모양을 계속 지켜야 함 |

## 결정

`install/update.mjs --dump-plan <파일> --project <경로>`가 `{ version, files: [{ path, mode, data(base64) }], blocks }`를 쓴다. 새 릴리스는 옛 커밋의 트리에서 이것을 하위 프로세스로 돌린다(환경 변수는 PATH·HOME·TMPDIR만, 60초). v1.0.0은 이 명령이 없어 init만 `planFiles`를 부른다. 돌리는 커밋은 릴리스 태그이면서 대상 태그의 조상일 때뿐이다: 기록의 `commit`은 커밋된 파일이라 누구나 고칠 수 있고, 조상은 대상의 서명이 해시로 함께 보증한다. 안 되면 전 방식, 그다음은 파일 바이트 그대로.

## 결과

- 모양을 바꾸면 `PLAN_VERSION`을 올린다. 모르는 버전을 만난 릴리스는 전 방식으로 떨어지므로 업데이트가 막히지 않는다.
- 이 명령이 든 첫 릴리스부터 듣는다. v1.0.0 adopt 프로젝트는 전 방식이다.
