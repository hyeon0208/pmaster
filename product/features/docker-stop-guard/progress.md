# docker-stop-guard 진행 기록

T-260: 자율 작업에서 도커를 끄거나 지우는 명령을 막기.

- 2026-12-31 task: T-260 (feature)
- 2026-12-31 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-31 risky: guard가 막는 것을 바꿈
- 2026-12-31 review: plan 2 reviewers, 17 findings (14 fixed)
- 2026-12-31 decision: 자기 것은 `scripts/dev-up`이 쓰는 이름(폴더와 경로 해시)으로 알아봄 — 폴더로 보면 compose 파일의 `name:`이나 같은 폴더 이름 때문에 운영 중인 묶음과 겹칠 수 있음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 자기 이름이 없는 compose `up`·`create`·`run`·`watch`도 막음 — 이름이 같은 묶음의 컨테이너를 멈추고 새로 만들고, 여기서 막아야 정리할 수 있는 이름으로 뜸, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 자기 이름이어도 `down -v`·`--rmi`는 막고 볼륨은 이름을 적어 지움 — 이름이 고정된 볼륨은 다른 서비스의 것일 수 있음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 자기 이름만 적은 컨테이너·볼륨·네트워크·이미지 지우기는 통과 — dev-up이 compose 없이도 그 이름의 컨테이너를 만듦, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 도커 자체를 끄는 `killall`·`pkill`·`osascript`·`systemctl`·`launchctl`도 막고 `prune`은 모두 막음 — 모든 서비스에 닿음, 의견 셋 일치(systemctl·launchctl은 위험 의견) (by 자율 작업)
- 2026-12-31 decision: 막을 명령을 공식 문서로 표에 적고 나머지는 통과, 하위 명령을 알 수 없으면 막음 — 안전한 명령만 통과시키면 평소 명령과 플러그인이 막힘, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 남의 볼륨을 붙인 `run`과 스크립트 안의 명령은 이번에 막지 않고 문서에 적음 — 작업이 말한 범위 밖이고 exec 같은 길이 남음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 다른 폴더의 dev-up과 compose-deploy를 막고, 기록 없는 `dev-up --down`이 포트로 끄지 않게 고침 — 막는 글이 권하는 명령이 다른 서비스를 끄면 안 됨, 검토자 둘과 의견 tech·risk (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (5 items) by 자율 작업
- 2026-12-31 번호: 같은 실행의 다른 작업이 T-254를 써서 T-260으로 바꿈
- 2026-12-31 red: c3999d5d에서 다섯 항목 모두 실패(guard가 막지 않음)
- 2026-12-31 fix: 510566d8 guard에 `dockerBlock`, `scripts/dev-up`의 `stop_app`. 그 뒤 옵션 다음에 오는 읽을 수 없는 하위 명령도 막음
- 2026-12-31 wiki: docs/wiki/architecture/guard-docker.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/architecture/guard-commands.md, docs/wiki/architecture/guard-deploys-and-patches.md, docs/wiki/decisions/guard.md, docs/wiki/features/autonomous-work.md, docs/adr/0068-autonomous-work-stops-only-its-own-containers.md
- 2026-12-31 확인 못 함: 실제 도커로 막는 명령과 통과하는 명령의 결과(작업의 조건: 돌리지 않음). 명령의 목록은 도커 공식 문서로 읽음
- 2026-12-31 확인 못 함: 실제 밤샘 실행의 리더가 막는 글을 보고 이름을 붙여 다시 쓰는지
- 2026-12-31 review: 코드 단계 pmx-review, judge, land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-31 self-correct: nothing due
- 2026-12-31 tests: 완료 기준 5개, guard·dev-up·자율 작업 세션·문서·위키의 테스트와 check:docs·check:config·check:skills 통과. 전체 테스트는 CI가 돌림
