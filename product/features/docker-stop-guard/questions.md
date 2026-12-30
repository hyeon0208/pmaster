# T-254 (docker-stop-guard): 정할 것

목표: 자율 작업이 도는 컴퓨터에서 다른 서비스의 운영 컨테이너와 DB를 지키면서, 세션이 자기가 띄운 시험 서버는 정리할 수 있게 한다. 기획: product/features/docker-stop-guard/intent.md, acceptance.json. 도커 명령은 실행하지 말 것(글만 읽고 판단).

1. 자기 것인지 아는 법. A) 이름: `scripts/dev-up`이 쓰는 `pmx-<폴더>-<경로 해시>`로 시작하고 명령에 `-p`로 적힌 것만(추천). B) compose 파일과 폴더가 자기 작업 폴더 안이면 통과. 문제: compose 파일의 `name:`이나 같은 폴더 이름 때문에 운영 중인 묶음과 이름이 겹치면 그것이 꺼짐. C) guard가 compose의 이름 규칙을 계산(환경 변수, .env, `name:`, 폴더 이름).
2. 이름 없는 `docker compose up`·`create`·`run`·`watch`. A) 막고 자기 이름을 붙이라고 알림(추천: 같은 이름의 묶음이 돌고 있으면 그 컨테이너를 멈추고 새로 만듦. 또 여기서 막아야 나중에 정리할 수 있는 이름으로 뜸). B) 작업 줄이 말한 멈추기와 지우기만 막고 통과. 연결한 프로젝트의 "Local run"이 `docker compose up -d --build`인 곳에서는 A면 리더가 한 번 막히고 이름을 붙여 다시 씀.
3. 자기 이름의 `compose down -v`·`--rmi`. A) 막고, 볼륨은 이름을 적어 `docker volume rm <자기 이름>_…`으로 지우게 함(추천: compose 파일에 이름이 고정된 볼륨은 운영 DB의 것과 같을 수 있음). B) 통과.
4. 컨테이너와 볼륨을 하나씩 지우는 명령에 자기 이름만 있을 때. A) 통과(추천: `scripts/dev-up`도 compose 없이 이 이름의 컨테이너를 만듦). B) compose만 통과.
5. 도커 자체를 끄기. A) `docker desktop stop|restart`만 막음. B) 여기에 `killall`·`pkill`로 Docker를 끄는 것과 `osascript`로 Docker를 종료하는 것도 막음(추천: 도커가 답하지 않을 때 AI가 실제로 할 법함). C) colima, orb, podman까지 모두.
6. `prune`(빌드 캐시 포함). A) 모두 막음(추천). B) 빌드 캐시만 통과.

# T-254 (docker-stop-guard): 기획 검토에서 나온 질문 셋

첫 질문 여섯은 정함: 이름으로 자기 것을 알아봄, 이름 없는 compose up도 막음, down -v·--rmi 막음, 자기 이름의 컨테이너·볼륨은 지울 수 있음, killall·pkill·osascript 등으로 도커를 끄는 것도 막음, prune 모두 막음. 기획: product/features/docker-stop-guard/intent.md. 도커 명령은 실행하지 말 것(글만 읽고 판단). 작업의 말: "자율 작업 세션에서만 컨테이너, 볼륨, 이미지, 네트워크를 멈추거나 지우는 명령을 막고, 자기 작업 폴더의 compose로 띄운 시험 서버를 정리하는 길은 남김."

1. 모르는 도커 하위 명령. A) 공식 문서의 멈추기, 지우기, 바꾸기(rename, service update, stack deploy 등) 명령을 표에 적어 막고 나머지는 통과(추천: guard의 배포 규칙과 같은 방식이고 평소 명령과 플러그인을 막지 않음. 새 명령이 생기면 표에 더해야 함). B) 안전하다고 아는 명령만 통과시키고 모르는 것은 막음.
2. 남의 볼륨을 붙여 띄우는 `docker run -v <이름>:…`·`create`. A) 이번에는 막지 않고, 데이터를 바꾸는 것(붙인 볼륨, exec, compose 파일의 고정 볼륨)은 이 규칙이 지키지 못한다고 문서에 적음(추천: 작업이 말한 범위는 멈추기와 지우기이고, exec와 compose의 같은 길이 남아 반쪽임). B) 자기 이름이 아닌 이름 붙은 볼륨을 붙이는 run·create를 막음.
3. 스크립트 안의 도커까지 보는 길(실행기가 세션의 PATH 앞에 검사용 docker를 둠). A) 이번에는 하지 않고 결정 기록에 버린 방법으로 적음(추천: 작업이 스크립트 안은 보지 못한다고 문서에 적으라고 함). B) 이번에 함.
