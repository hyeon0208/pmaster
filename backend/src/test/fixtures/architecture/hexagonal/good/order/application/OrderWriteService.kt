package com.acme.domain.order.application

import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import com.acme.domain.member.application.MemberReadService
import com.acme.domain.order.application.port.OrderStore
import com.acme.domain.order.domain.Order

@Service
@Transactional
class OrderWriteService(
    private val orderStore: OrderStore,
    private val memberReadService: MemberReadService,
) {
    private val logger = LoggerFactory.getLogger(javaClass)

    fun placeOrder(order: Order): Order = orderStore.save(order)
}
