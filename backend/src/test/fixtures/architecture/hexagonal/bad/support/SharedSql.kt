package com.acme.domain.support

import org.springframework.jdbc.core.JdbcTemplate

class SharedSql(
    val template: JdbcTemplate,
)
