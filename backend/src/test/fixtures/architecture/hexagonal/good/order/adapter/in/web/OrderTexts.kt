package com.acme.domain.order.adapter.`in`.web

import com.acme.domain.order.application.OrderWriteService
import com.acme.domain.order.domain.Order
import com.acme.domain.support.*

class OrderTexts(
    private val text: ShortText,
    private val orderWriteService: OrderWriteService,
) {
    fun save(order: Order) = orderWriteService.save(order)
}
