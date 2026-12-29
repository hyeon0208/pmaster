package com.acme.domain.support.error

import org.springframework.web.bind.annotation.RestControllerAdvice

@RestControllerAdvice
class GlobalExceptionHandler

fun statusOf(code: ErrorCode): Int = 404
