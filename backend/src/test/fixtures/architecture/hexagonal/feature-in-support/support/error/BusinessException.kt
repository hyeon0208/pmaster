package com.acme.domain.support.error

import com.acme.domain.order.domain.OrderStatus

class BusinessException(
    val status: OrderStatus,
)
