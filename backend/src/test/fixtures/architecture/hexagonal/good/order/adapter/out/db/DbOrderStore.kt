package com.acme.domain.order.adapter.out.db

import org.springframework.stereotype.Component
import com.acme.domain.order.application.port.OrderStore
import com.acme.domain.order.domain.Order

@Component
class DbOrderStore(
    private val orderRepository: JpaOrderRepository,
) : OrderStore {
    override fun save(order: Order): Order = order
}
