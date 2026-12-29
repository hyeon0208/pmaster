package com.acme.domain.member.domain

import com.acme.domain.support.error.ErrorCode
import com.acme.domain.support.error.ErrorCode.ORDER_CLOSED

class MemberRules(
    val closed: ErrorCode = ORDER_CLOSED,
)
