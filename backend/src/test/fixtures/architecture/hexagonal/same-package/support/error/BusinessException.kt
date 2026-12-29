package com.acme.domain.support.error

class BusinessException(
    val handler: GlobalExceptionHandler,
    val errorCode: ErrorCode,
)
