package com.acme.domain.order.adapter.`in`.web.dto

import org.hibernate.validator.*
import org.hibernate.validator.constraints.Length

data class CreateOrderRequest(
    @field:Length(max = 100) val note: String,
)
