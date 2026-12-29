package com.acme.domain.support

import org.springframework.jdbc.core.JdbcTemplate

private val logger = "sql"

fun save(template: JdbcTemplate): Int = template.fetchSize

class SharedSql(
    val template: JdbcTemplate,
)
