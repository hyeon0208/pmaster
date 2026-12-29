package com.acme.domain.support.error

class BusinessException(
    val errorCode: ErrorCode,
    override val message: String,
) : RuntimeException(message)
