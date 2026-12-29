package com.acme.domain.support.error

import org.springframework.http.HttpStatus

fun message(status: HttpStatus): String = status.name
