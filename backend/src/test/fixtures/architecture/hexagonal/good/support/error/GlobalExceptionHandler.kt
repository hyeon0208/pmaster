package com.acme.domain.support.error

import org.springframework.web.bind.annotation.RestControllerAdvice

private val message = org.springframework.http.HttpStatus.OK.name

@RestControllerAdvice
class GlobalExceptionHandler
