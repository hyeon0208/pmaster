package com.acme.domain.support.error

class BusinessException : RuntimeException("status: $defaultStatus")
