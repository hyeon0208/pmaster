package com.acme.domain.order.domain

import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID
import kotlin.math.max
import com.acme.domain.support.error.BusinessException
import com.acme.domain.support.error.ErrorCode

/** Not a use of [org.springframework.web.client.RestClient] or jakarta.persistence.Entity. */
class Order(
    val id: Long,
    val price: BigDecimal,
    val placedAt: LocalDateTime,
) {
    // Saved by com.acme.domain.order.adapter.out.db.DbOrderStore.
    val note = "jakarta.persistence.Entity"
    val number: UUID = java.util.UUID.randomUUID()

    fun cancel(): Unit = throw BusinessException(ErrorCode.ORDER_CLOSED, """org.hibernate.Session""")
}
