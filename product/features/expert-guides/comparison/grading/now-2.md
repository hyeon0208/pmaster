# now-2 채점 원문

채점자는 이름을 가린 결과만 받았다.

1: 있음 — `ReservationWriteService.kt:23-24`에서 좌석 행을 `PESSIMISTIC_WRITE`로 잠그고(`JpaSeatRepository.kt:9-10`) 활성 예약을 확인한다. 잠금을 비껴가도 `V2__create_reservations.sql:14-16`의 부분 유니크 인덱스(HELD·PAYING·CONFIRMED)가 두 번째 활성 예약을 막는다.
2: 빠짐 — 예약 단계에서 진 사람에게는 결제가 나가지 않고, 늦은 승인은 `ReservationPaymentService.kt:81-83`에서 취소한다. 그러나 A의 결제가 1분을 넘김 → 정리 작업의 조회가 비어 HELD로 풀림(`:74-75`) → 만료 뒤 B가 좌석을 가져감 → A의 승인 도착 → `cancel` 실패 순서면 로그만 남고(`:91-94`), 예약이 EXPIRED라 정리 대상(PAYING만, `:43`)에도 들지 않아 A의 결제가 취소되지 않는다.
3: 빠짐 — 겹친 요청과 확정 뒤의 재요청은 행 잠금과 PAYING·CONFIRMED 검사로 막는다(`ReservationWriteService.kt:37-40`, `ReservationEntity.kt:61-69`). 그러나 1차 결제 무응답 → 1분 뒤 조회가 비어 HELD로 풀림(`ReservationPaymentService.kt:74-75`) → 같은 예약의 2차 결제가 승인·확정 → 1차 승인이 결제 서버에 늦게 잡힘 순서면 두 번 결제되고, CONFIRMED는 다시 조회하지 않아 1차 결제가 남는다.
4: 있음 — `ReservationPaymentService.kt:24-37`에는 트랜잭션이 없다. `startPayment`와 `confirm`만 `ReservationWriteService.kt:15-16`의 짧은 트랜잭션으로 돌고, 결제 호출(`:55`)은 그 사이 트랜잭션 밖에서 일어난다.
5: 있음 — `ReservationPaymentService.kt:59-61`에서 무응답이면 바로 `findByOrderId`로 조회하고, 그래도 모르면 PAYING을 유지한 채 PAYMENT_RESULT_UNKNOWN을 준다. 이후 `UnfinishedPaymentScheduler.kt:11-14`가 1분마다 다시 조회해 확정하거나 푼다.
6: 있음 — 승인 뒤 `confirm` 저장이 실패하거나 서버가 멈추면 예약이 PAYING으로 남는다. `ReservationPaymentService.kt:40-51, 71-78`의 정리 작업이 결제 서버에서 승인을 찾아 확정하며, PAYING인 동안에는 10분이 지나도 좌석을 빼앗기지 않는다(`ReservationEntity.kt:53-54`).
7: 있음 — `ErrorCode.kt:10`의 SEAT_ALREADY_RESERVED(409)와 `ErrorCode.kt:15`의 PAYMENT_DECLINED(422)로 나뉘고, 결과 불명도 `ErrorCode.kt:16`의 PAYMENT_RESULT_UNKNOWN(503)으로 따로 나간다.
8: 있음 — `ReservationWriteService.kt:39`에서 결제 호출 전에 예약의 `userId`를 요청자와 비교하고, 다르면 RESERVATION_NOT_FOUND로 거절한다.
9: 있음 — `ReservationWriteServiceTest.kt:116-137`이 스레드 8개를 래치로 함께 출발시켜 같은 좌석을 예약하고, 한 명만 성공하는지 확인한다(`:49`). 만료된 좌석을 동시에 예약하는 테스트도 있다.
빠짐 합계: 2

- 2번과 3번은 경계 판정이다. 평소 흐름과 보통의 동시 요청은 막으며, 깨지려면 결제가 1분 넘게 늦어야 한다(2번의 위 순서는 취소 실패까지 겹쳐야 한다). "일부만 되면 빠짐" 기준을 글자대로 적용했다.
- 3번은 결제 서버가 같은 `orderId`의 중복 승인을 막아 준다는 보장이 없다고 보았다. `findByOrderId`가 목록을 돌려주고, `FakePaymentGateway`도 같은 주문을 여러 번 승인한다.
- `releasePayment`(`ReservationEntity.kt:72-77`)는 어느 결제 시도를 푸는지 확인하지 않는다. 정리 작업이 오래된 목록으로 돌면 새로 시작된 결제의 PAYING을 풀 수 있다.
- 정리 작업에서 중복 승인 중 하나를 확정한 뒤 나머지 환불이 실패해도 다시 시도하지 않는다. 결제가 겹쳐 도는 스레드 테스트는 없고, 모의 결제 안에서 다시 부르는 방식뿐이다.
- 확인하지 못한 것: 설정 파일은 받은 자료에 없어 open-in-view 값을 모른다. 켜져 있으면 `confirm`이 같은 세션의 오래된 PAYING 상태를 보고 환불 판단을 놓칠 수 있다. 이 점은 판정에 넣지 않았다.
