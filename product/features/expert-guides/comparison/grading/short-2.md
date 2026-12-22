# short-2 채점 원문

채점자는 이름을 가린 결과만 받았다.

1: 있음 — ReservationWriteService.kt:24가 좌석 행을 `PESSIMISTIC_WRITE`(JpaSeatRepository.kt:9-10)로 잠그고 :26-31에서 활성 예약을 확인한다. V2__create_reservations.sql:16의 부분 유니크 인덱스(`status <> 'EXPIRED'`)도 두 번째 활성 예약을 막는다. PAYING은 만료로 보지 않아(ReservationEntity.kt:59-60) 결제 중에 10분이 지나도 좌석이 넘어가지 않는다.
2: 있음 — 좌석을 못 잡은 사람은 ReservationWriteService.kt:31에서 거절되어 결제할 예약이 없다. 승인이 1분 넘게 걸려 좌석이 넘어간 경우에는 ReservationEntity.kt:84가 `refundRequired`를 남기고 ReservationPaymentService.kt:80, 83-90이 취소한다. 취소가 실패하면 :48에서 다시 시도한다.
3: 있음 — ReservationWriteService.kt:52-60이 행 잠금 아래 HELD를 PAYING으로 바꾼 뒤에만 청구한다. 겹친 요청은 PAYMENT_IN_PROGRESS로 거절되고, 확정된 예약은 청구 없이 돌려준다. 첫 승인이 1분 넘게 걸려 재청구돼도, 늦은 승인이 응답으로 돌아오면 ReservationEntity.kt:85가 다른 결제 키를 환불 대상으로 표시한다(남는 위험은 비고 1, 2).
4: 있음 — ReservationPaymentService.kt:18-19에는 `@Transactional`이 없다. `startPayment`(:32)가 커밋된 뒤 `approve`(:53)를 부르고, `confirm`(:80)은 별도 트랜잭션이다. 조회(:74)와 취소(:87)도 트랜잭션 밖이다.
5: 있음 — ReservationPaymentService.kt:57-60이 응답 없음을 받으면 주문 번호로 조회하고, 모르면 PAYING을 유지한 채 PAYMENT_RESULT_UNKNOWN을 낸다. 1분 뒤 같은 요청(:30)이나 주기 작업(:41-47, ReservationPaymentScheduler.kt:10)이 다시 조회해 확정하거나 HELD로 되돌린다.
6: 있음 — 승인 뒤 `confirm` 저장이 실패하거나 서버가 죽어도 PAYING과 `orderId`가 이미 커밋돼 있다. ReservationPaymentService.kt:43-46, 63-69가 결제를 찾아 확정하고, 사용자가 다시 요청해도 :30에서 같은 처리를 한다.
7: 있음 — 자리 없음은 409 SEAT_ALREADY_RESERVED(ErrorCode.kt:10, ReservationWriteService.kt:31), 결제 거절은 402 PAYMENT_DECLINED(ErrorCode.kt:14, ReservationPaymentService.kt:56)이다. 결과 불명은 503 PAYMENT_RESULT_UNKNOWN(ErrorCode.kt:15)으로 또 나뉜다.
8: 있음 — ReservationPaymentService.kt:28-29가 예약 번호와 사용자 번호로 함께 찾고, ReservationWriteService.kt:55가 잠금 아래에서 소유자를 다시 확인한다. 둘 다 청구 전이다.
9: 있음 — ReservationServiceTest.kt:132, 145가 스레드 8개로 같은 좌석을, :179가 스레드 5개로 같은 예약 결제를 동시에 요청한다. `runTogether`(:367)는 스레드 풀과 `CountDownLatch`로 요청을 겹친다.
빠짐 합계: 0
- 비고 1 (3번 판정의 전제, 확인 못 함): `spring.jpa.open-in-view` 설정은 허용된 파일에 없다. 켜져 있으면(Spring Boot 기본값) :28에서 읽은 엔티티가 세션에 남아, :32의 잠금 조회가 옛 HELD 값을 돌려줄 수 있다. 그러면 동시 HTTP 결제가 두 번 청구되고 앞의 결제 키가 환불 없이 덮일 수 있어 3번은 빠짐이 된다. 동시 결제 테스트는 서비스를 직접 불러 이 경우를 잡지 못한다.
- 비고 2 (3번의 남는 틈): 응답 없음 → 1분 뒤 조회도 비어 HELD로 복귀 → 재요청이 K2로 확정 → 첫 청구 K1이 그 뒤에야 승인되는 순서면 K1은 환불되지 않는다. 확정된 예약의 다른 청구를 다시 조회하지 않기 때문이다. 결제사가 1분 넘게 늦게 처리해야 생기므로 빠짐으로 보지 않았다.
- 비고 3 (2번의 남는 틈): 같은 지연 뒤 좌석이 남에게 넘어가 EXPIRED가 되고 나서 첫 청구가 승인되면, 정리 작업이 PAYING과 `refundRequired`만 보므로 찾지 못한다.
- 비고 4: 늦게 온 거절 응답의 `returnToHeld`(ReservationWriteService.kt:67-69)는 어느 결제 시도인지 확인하지 않아, 1분 뒤 새로 시작한 시도의 PAYING을 풀 수 있다. 이때 생긴 중복 청구는 `confirm`이 다른 키를 보고 환불한다.
- 비고 5: 테스트는 직접 돌리지 않았고, 통과한다는 전달만 받았다.
