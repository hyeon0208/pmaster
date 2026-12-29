---
description: Read when you wonder why the task list and progress records are not in the repository, how a project finds them, or want to move them again.
---
# 0058 작업 목록과 진행 기록은 저장소 밖, 이 컴퓨터에 둔다

- 날짜: 2026-12-28
- Status: accepted (hyeonjun)
- 기능: `product/features/local-tasks/` (T-240)

## 맥락

PR마다 `TASKS.md`를 고쳐 서로 충돌했다. 최근 30일 커밋 179개 가운데 146개가 이 파일을 고쳤다. `progress.md`는 개인의 진행 기록이라 공유할 필요가 없다.

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 자리 | 저장소 밖 `~/.pmaster/projects/<이름>/` | 저장소 안에 두고 git에서 무시: worktree마다 따로 생겨 서로 못 봄. 작업마다 파일 하나: 번호가 겹치고 개인 기록이 PR에 계속 나옴 |
| 어느 목록을 쓰나 | 기록 폴더에 있으면 그것 | 설정 키: 켜고 끄는 것을 잊으면 두 목록이 갈라짐 |
| 형식의 버전 | `project.json`에 적고, 모르는 버전이면 쓰지 않음 | 적지 않음: 나중에 이미 만든 폴더의 형식을 짐작해야 함 |
| 목록이 없을 때 | 까닭을 말하고 멈춤 | 빈 목록을 만듦: 진행 중인 작업이 없는 것으로 보여 검사가 꺼짐 |

## 결정

- 같은 저장소의 worktree는 목록 하나를 함께 본다. 진행 중인 작업의 주인은 브랜치다.
- 상태는 넷이다. 검사 통과는 머지 대기이고, 합쳐진 것이 git이나 GitHub로 확인돼야 완료다.

## 바뀌는 앞 결정

- [0006](0006-stage-from-records.md): 단계는 그대로 기록에서 계산한다. 기록이 있는 자리만 바뀐다.
- [0008](0008-active-task-record.md): 목록이 하나이므로 다른 브랜치의 작업을 찾는 데 따로 적은 기록이 필요 없다. 옛 방식에서만 쓴다.
- [0044](0044-new-duplicate-task-numbers-fail.md): 번호는 명령이 정하므로 겹치지 않는다. 겹침 검사는 옛 방식에서만 쓴다.

## 결과

- 다른 컴퓨터나 GitHub에서는 목록을 볼 수 없고, 컴퓨터가 고장 나면 잃는다.
- 바꾸는 비용: 모든 프로젝트의 기록을 다시 옮겨야 한다.
