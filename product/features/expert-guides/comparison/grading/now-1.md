# now-1 채점 원문

채점자는 이름을 가린 결과만 받았다.

1: 있음 — `ReservationWriteService.kt:23-24`에서 좌석 행과 살아 있는 예약 행을 `PESSIMISTIC_WRITE`로 잠그고(`JpaSeatRepository.kt:10-12`, `JpaReservationRepository.kt:16-18`), `V2__create_reservations.sql:14`의 부분 유니크 인덱스가 한 번 더 막는다. 만료 직전 결제 시작과 새 예약이 겹쳐도 같은 예약 행 잠금에서 차례가 정해지고, PAYING이면 만료 시각이 지나도 넘어가지 않는다(`ReservationEntity.kt:48-53`).
2: 있음 — 예약을 얻지 못한 사람은 `ReservationWriteService.kt:28`에서 거절되어 결제할 예약이 없다. 승인이 늦게 와 좌석이 이미 넘어갔으면 `confirm`이 null을 돌려주고 `ReservationPaymentService.kt:82-86`에서 취소한다(취소까지 실패하는 경우는 비고 참고).
3: 빠짐 — PAYING 잠금(`ReservationEntity.kt:59-66`)이 보통의 재요청은 막지만, 복구의 `releasePayment`(`ReservationPaymentService.kt:66-69`, `ReservationWriteService.kt:61-63`)는 어느 결제 시도인지, 시작한 지 1분이 지났는지를 잠근 뒤 다시 확인하지 않는다. 서버 두 대가 같은 예약을 복구 목록에 담음 → 한 대가 HELD로 되돌림 → 사용자가 다시 결제해 승인 대기 중 → 다른 한 대가 빈 조회 결과로 또 HELD로 되돌림 → 사용자가 다시 누름, 이 순서면 `approve`가 두 번 나간다.
4: 있음 — `ReservationPaymentService.kt:32-45`에는 트랜잭션이 없고, `startPayment`와 `confirm`은 다른 빈(`ReservationWriteService`)의 짧은 트랜잭션이라 `approve`(35줄)는 커밋 뒤에 불린다.
5: 있음 — `ReservationPaymentService.kt:39-41`에서 바로 주문 번호로 조회하고, 그래도 모르면 PAYING을 유지한 채 `PAYMENT_RESULT_UNKNOWN`을 낸다. 이후 30초마다 도는 `recoverPayments`(48-64줄)가 다시 조회해 확정하거나 되돌린다.
6: 있음 — 승인 뒤 `confirm` 저장이 실패하거나 서버가 멈추면 PAYING이 남고, `ReservationPaymentService.kt:48-73`이 `findByOrderId`로 승인을 찾아 확정하거나 환불한다.
7: 있음 — 자리 없음은 `SEAT_ALREADY_RESERVED` 409(`ErrorCode.kt:10`), 카드 거절은 `PAYMENT_DECLINED` 402(`ErrorCode.kt:15`), 결과 모름은 `PAYMENT_RESULT_UNKNOWN` 503(`ErrorCode.kt:16`)으로 나뉜다.
8: 있음 — `ReservationWriteService.kt:47-49`에서 `userId`가 다르면 결제 호출 전에 `RESERVATION_NOT_FOUND`를 던진다.
9: 있음 — `ReservationWriteServiceTest.kt:53-75`에서 스레드 8개가 `CountDownLatch`로 함께 출발해 같은 좌석을 예약하고, 1건만 성공하는지 확인한다.
빠짐 합계: 1

- 3번은 한 대에서도 깨질 수 있다. 결제사가 1분 넘게 늦게 승인하면 복구가 빈 조회를 "결제 안 됨"으로 보고 HELD로 되돌려 재결제가 가능하다. `approve`가 같은 주문 번호의 중복을 막는다는 보장은 시작 코드에 없다.
- 두 번 승인되고 응답이 모두 오면 뒤의 것은 취소된다. 하지만 두 번째 응답이 끊기면 41줄의 `firstOrNull()`이 첫 승인만 보고 성공으로 끝날 수 있고, 예약이 CONFIRMED라 복구 대상에서도 빠져 두 번째 결제가 남는다.
- 2번의 약점: 예약이 이미 EXPIRED나 CONFIRMED일 때 `cancel`이 실패하면 로그만 남고(`ReservationPaymentService.kt:87-92`) 다시 시도하지 않는다. 결제사 승인이 복구 뒤에 생기고 응답도 끊긴 경우 역시 취소되지 않는다. 취소 실패의 재시도까지 요구하면 2번도 빠짐이다.
- 동시 테스트는 예약에만 있다. 결제의 겹침은 `approve` 안에서 같은 스레드로 다시 부르는 방식(`ReservationPaymentServiceTest.kt:68-81`)이고, 복구와 결제가 겹치는 테스트는 없다.
- 테스트는 직접 돌리지 않았고, 통과한다는 전달 내용을 전제로 코드만 읽고 채점했다.
