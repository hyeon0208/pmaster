package com.acme.domain.order.application.port

import com.acme.domain.order.domain.Order

interface OrderStore {
    fun save(order: Order): Order
}
