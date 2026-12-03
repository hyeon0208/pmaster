package com.example.app.support.error

import com.example.app.support.logging.TraceIdFilter
import org.slf4j.LoggerFactory
import org.slf4j.MDC
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice

@RestControllerAdvice
class GlobalExceptionHandler {
    private val logger = LoggerFactory.getLogger(javaClass)

    @ExceptionHandler(BusinessException::class)
    fun handleBusiness(exception: BusinessException): ResponseEntity<ErrorResponse> =
        response(exception.errorCode, exception.message)

    @ExceptionHandler(IllegalArgumentException::class)
    fun handleInvalidRequest(exception: IllegalArgumentException): ResponseEntity<ErrorResponse> =
        response(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", exception.message ?: "The request is invalid.")

    @ExceptionHandler(Exception::class)
    fun handleUnexpected(exception: Exception): ResponseEntity<ErrorResponse> {
        logger.error("An unexpected system error occurred.", exception)

        return response(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "A temporary error occurred. Try again later.")
    }

    private fun response(errorCode: ErrorCode, message: String): ResponseEntity<ErrorResponse> =
        response(errorCode.status, errorCode.name, message)

    private fun response(status: HttpStatus, code: String, message: String): ResponseEntity<ErrorResponse> =
        ResponseEntity
            .status(status)
            .body(ErrorResponse(code = code, message = message, traceId = MDC.get(TraceIdFilter.TRACE_ID_MDC_KEY) ?: ""))
}
