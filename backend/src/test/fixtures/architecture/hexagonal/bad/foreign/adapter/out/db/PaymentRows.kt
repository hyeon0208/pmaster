package com.acme.domain.foreign.adapter.out.db

import com.acme.domain.payment.adapter.out.db.JpaPaymentRepository

class PaymentRows(
    private val paymentRepository: JpaPaymentRepository,
)
