package com.acme.domain.order.adapter.`in`.web

import org.springframework.web.bind.annotation.RestController
import com.acme.domain.order.adapter.`in`.web.dto.OrderResponse
import com.acme.domain.order.application.OrderWriteService
import com.acme.domain.order.domain.Order

@RestController
class OrderController(
    private val orderWriteService: OrderWriteService,
)
