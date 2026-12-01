package com.example.app.support.error

import org.springframework.http.HttpStatus

enum class ErrorCode(
    val status: HttpStatus,
    val message: String,
) {
    ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "item을 찾을 수 없습니다."),
}
