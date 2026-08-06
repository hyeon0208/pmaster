package com.example.projecttemp.support.error

data class ErrorResponse(
    val code: String,
    val message: String,
    val traceId: String,
)
