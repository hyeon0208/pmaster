package com.acme.domain.support.error

enum class ErrorCode {
    ORDER_CLOSED,
    ;

    fun status(): Int = statusOf(this)
}
