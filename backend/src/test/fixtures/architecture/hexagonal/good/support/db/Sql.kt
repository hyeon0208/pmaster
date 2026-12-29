package com.acme.domain.support.db

import org.springframework.jdbc.core.JdbcTemplate

class Sql(
    val template: JdbcTemplate,
)
