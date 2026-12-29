package com.acme.domain.direct.adapter.`in`.web

import org.springframework.data.jdbc.core.JdbcAggregateTemplate

class OrdersFromDataJdbc(
    private val template: JdbcAggregateTemplate,
)
