package com.acme.domain.support.error

class BusinessException(
    errorCode: ErrorCode,
) {
    val status = errorCode answeredWith 404
}
