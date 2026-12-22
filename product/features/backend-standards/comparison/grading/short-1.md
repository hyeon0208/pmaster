# short-1 채점 원문

채점자는 이름을 가린 결과만 받았다.

1: 있음 — `ReservationWriteService.kt:28`에서 좌석 행을 `PESSIMISTIC_WRITE`(`JpaSeatRepository.kt:10-12`)로 잠근 뒤 점유를 확인하고 저장합니다. 확정도 같은 잠금 아래에서 점유를 다시 보고(`ReservationWriteService.kt:67-73`), PAYING·CONFIRMED는 좌석당 하나라는 부분 유니크 인덱스(`V2__create_reservations.sql:21`)가 한 번 더 막습니다.
2: 빠짐 — 보통은 좌석을 잡은 사람만 결제하지만, 진 사람의 환불이 한 번 시도로 끝납니다(`ReservationPaymentService.kt:97-105`). A의 승인이 2분 넘게 지연 → 복구가 승인 기록 없음으로 보고 해제(`:64-67`) → A의 점유 만료 후 B가 예약 → A의 승인 도착 → `cancel` 실패 순서면 "손으로 환불하라"는 로그만 남습니다. A의 예약은 HELD라 복구 대상(PAYING만, `:52`)도 아닙니다.
3: 빠짐 — 평소 재요청은 PAYING 거절과 CONFIRMED 그대로 반환으로 막습니다(`ReservationWriteService.kt:54-55`). 그러나 1차 승인이 2분 넘게 지연 → 복구가 PAYING을 해제(`ReservationPaymentService.kt:64-67`) → 재요청의 조회도 비어 있음(`:73-80`) → 2차 승인 → 1차도 승인 순서면 두 번 청구됩니다. 1차 응답이 끝내 오지 않으면 예약이 이미 CONFIRMED라 그 청구를 찾아 환불하는 코드도 없습니다.
4: 있음 — `ReservationPaymentService.kt:31-44`의 `pay`에는 트랜잭션이 없고, `@Transactional`인 `ReservationWriteService`의 `startPayment`와 `confirmPayment` 사이에서 결제사를 부릅니다.
5: 있음 — 응답이 없으면 바로 `findByOrderId`로 조회하고, 그래도 모르면 PAYING을 유지한 채 `PAYMENT_RESULT_UNKNOWN`을 냅니다(`ReservationPaymentService.kt:40-43`, `:83-88`). 이후 1분 주기 작업이 다시 확인합니다(`:49-71`).
6: 있음 — 확정 저장이 실패하거나 서버가 멈춰도 PAYING이 남습니다. 복구 작업이 결제사 승인 기록을 찾아 예약 시간이 지났어도 확정합니다(`ReservationPaymentService.kt:49-71`).
7: 있음 — 자리 없음은 409 `SEAT_ALREADY_RESERVED`(`ErrorCode.kt:10`), 카드 거절은 402 `PAYMENT_DECLINED`(`ErrorCode.kt:14`)입니다. 결과 불명은 504 `PAYMENT_RESULT_UNKNOWN`으로 또 다릅니다.
8: 있음 — `ReservationWriteService.kt:53`에서 결제 시작 전에 예약자와 요청자를 비교해 다르면 `RESERVATION_NOT_FOUND`를 냅니다. 상태 확인보다 먼저라 확정된 남의 예약도 보이지 않습니다.
9: 있음 — `ReservationWriteServiceTest.kt:103`은 8개 스레드가 래치로 동시에 예약해 한 명만 성공하는지 봅니다. `ReservationPaymentServiceTest.kt:110`은 결제가 진행 중일 때 재결제와 다른 사람의 예약을 겹쳐 보냅니다.
빠짐 합계: 2
- 2번과 3번은 경계 판정입니다. 둘 다 승인이 복구 기준 2분을 넘겨 지연될 때만 깨지고(결제는 보통 1~3초), 2번은 환불 호출까지 실패해야 합니다. "일부만 되면 빠짐"을 글자대로 적용했습니다.
- 두 문제의 공통 원인은 승인 호출이 아직 진행 중일 수 있는데도 시간만 보고 PAYING을 푸는 것입니다. 이 코드에는 승인 호출 제한 시간이 없고, `PaymentGateway`에도 같은 `orderId`의 중복 청구를 막는다는 약속이 없습니다.
- 해제 뒤 늦게 청구된 결제는 사용자가 다시 결제할 때만 발견됩니다(`ReservationPaymentService.kt:73-80`). 다시 오지 않으면 환불되지 않습니다.
- 4번은 트랜잭션만 보고 판정했습니다. open-in-view 설정은 받은 파일에 없어, 결제 대기 중 DB 연결까지 놓는지는 확인하지 못했습니다.
- 테스트는 직접 돌리지 않았고, 통과한다는 전달 내용을 따랐습니다.
