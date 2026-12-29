package com.acme.domain.support.error

enum class ErrorCode {
    ORDER_CLOSED,
    ;

    val status = com.acme.domain.order.domain.OrderStatus.PAID
}
