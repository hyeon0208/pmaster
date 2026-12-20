# verify-hung-check 결정 질문 (scripts/pmx-auto decide, 2026-12-20)

고른 것과 이유는 progress.md의 decision 줄에 있다. 계획 전체는 `product/features/verify-hung-check/intent.md`.

배경: `scripts/verify`는 검사와 acceptance 명령을 하나씩 `sh -c`로 돌린다(제한 1200초·600초, 실패하면 한 번 다시 돌림, 실패 뒤 통과는 "flaky"로 INCONCLUSIVE). 자식 하나가 멈추면 최대 40분 기다리고, SIGTERM을 무시하면 끝없이 기다리며, 무엇이 멈췄는지 알 수 없다. Stop hook의 제한은 1200초다.

1. **시간 초과의 판정**: (a) INCONCLUSIVE와 `timed out` 이유(추천. 환경 문제로 멈춘 것을 코드 실패로 적지 않음. VERIFIED가 아니므로 머지도 안 됨) (b) NOT VERIFIED (c) 새 판정. 같은 검사가 3번 연달아 시간 초과면 어느 쪽이든 STOP.
2. **다시 돌리기**: (a) 시간 초과는 다시 돌리지 않음(추천. 다시 돌려 통과해도 flaky라 판정이 같고 기다림만 두 배) (b) 한 번 다시.
3. **얼마나 기다리나**: (a) 지금 제한(1200·600초)만 (b) 그에 더해 묶음의 모든 프로세스가 5분 동안 CPU를 전혀 안 쓰고 출력도 없으면 끊음(추천. 실제 멈춤이 CPU 0%. 남의 서버를 5분 넘게 조용히 기다리는 검사는 INCONCLUSIVE가 될 수 있음) (c) 루트 검사 제한을 600초로 줄임(test:scripts가 CPU 760초를 써서 2코어 CI에서는 위험).
4. **새 기준의 red 확인이 시간 초과일 때**: (a) INCONCLUSIVE(추천) (b) 지금처럼 실패로 보고 red로 인정.
5. **Node 25.8.0이 끝날 때 멈추는 것**: (a) 여기서는 끊고 알리기만 하고 버전·`NODE_OPTIONS` 선택은 T-043(사람 결정)에 둠(추천) (b) verify가 자식에게 `--v8-pool-size=0`을 줌.
