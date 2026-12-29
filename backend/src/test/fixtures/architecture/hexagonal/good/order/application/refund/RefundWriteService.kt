package com.acme.domain.order.application.refund

import org.springframework.stereotype.Service
import com.acme.domain.order.application.refund.port.RefundStore

@Service
class RefundWriteService(
    private val refundStore: RefundStore,
)
