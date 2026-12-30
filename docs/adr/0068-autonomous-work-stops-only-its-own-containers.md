---
description: Read when you wonder why autonomous work may stop or delete Docker containers only by a name with its folder's hash, why compose up without that name is blocked too, or why commands inside scripts and data in volumes are not covered.
---
# 0068 자율 작업은 자기 이름의 컨테이너만 멈추고 지운다

- 날짜: 2026-12-31
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/docker-stop-guard/` (TASKS.md T-254)

## 맥락

자율 작업이 도는 컴퓨터에서 다른 서비스의 컨테이너와 DB도 돌 수 있다. guard는 도커 이미지를 올리는 것만 막아서, 시험 서버를 정리하려던 명령이 다른 서비스를 끄거나 볼륨을 지울 수 있었다. 지운 볼륨은 되돌릴 수 없다.

## 선택지

| 정할 것 | 고른 것 | 고르지 않은 것과 까닭 |
|---|---|---|
| 자기 것을 아는 법 | `scripts/dev-up`이 쓰는 이름(폴더와 경로 해시)이 명령에 적혀 있을 때 | 작업 폴더의 compose 파일이면 통과: `name:`이나 같은 폴더 이름으로 운영 중인 묶음과 겹침. compose의 이름 규칙을 guard가 계산: 규칙을 베껴야 하고 틀리면 남의 것을 지움 |
| 이름 없는 compose `up`·`create`·`run`·`watch` | 막음 | 통과: 이름이 같은 묶음의 컨테이너를 새로 만들고, 정리할 수 없는 이름으로 뜸 |
| 자기 이름의 `down -v`·`--rmi` | 막고 볼륨은 이름을 적어 지움 | 통과: 이름이 고정된 볼륨은 다른 서비스의 것일 수 있음 |
| 막을 명령 | 공식 문서의 멈추기, 지우기, 바꾸기 명령을 표에 적음 | 아는 명령만 통과: 평소 명령과 플러그인이 막혀 밤 작업이 멈춤 |
| 스크립트 안의 명령 | 막지 못한다고 적음 | 세션의 PATH 앞에 검사용 `docker` 두기: 절대 경로와 API를 놓치고 실행기가 바뀜. 자율 작업 전용 도커: 세션의 격리는 T-166 |
| 남의 볼륨을 붙이는 `run` | 막지 못한다고 적음 | 막기: 컨테이너 안에서 하는 일과 compose의 고정 볼륨이 남아 반쪽임 |

## 결정

- 규칙은 자율 작업 세션에만 쓴다. 배포 규칙(`DEPLOY`)에 넣지 않는다.
- 이름의 식은 `scripts/dev-up`과 guard 두 곳에 있고 시험이 둘을 견준다.
- `scripts/dev-up --down`은 worktree에서 띄운 기록이 없으면 포트로 프로세스를 끄지 않는다.

지금 동작은 [자율 작업과 도커](../wiki/architecture/guard-docker.md)에 있다.

## 결과

- 연결한 프로젝트의 "Local run"이 이름 없는 `docker compose up`이면 자율 작업의 리더가 한 번 막히고, 막는 글의 이름을 붙여 다시 쓴다.
- 잃으면 안 되는 DB가 있는 컴퓨터는 이 규칙만으로 안전하지 않다. 사람이 백업하거나 다른 컴퓨터를 쓴다.
- 자율 작업이 남의 볼륨을 붙이거나 스크립트로 지운 일이 확인되면 다시 본다.
