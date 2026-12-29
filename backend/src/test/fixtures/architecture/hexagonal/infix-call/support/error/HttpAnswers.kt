package com.acme.domain.support.error

import org.springframework.http.HttpStatus

infix fun ErrorCode.answeredWith(code: Int): HttpStatus = HttpStatus.valueOf(code)
