package com.example.projecttemp.support.test

import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Component

@Component
class DatabaseCleaner(
    private val jdbcTemplate: JdbcTemplate,
) {
    fun clean() {
        val tableNames = jdbcTemplate.queryForList(
            """
            SELECT TABLE_NAME
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_SCHEMA = 'PUBLIC' AND TABLE_TYPE = 'BASE TABLE'
            """.trimIndent(),
            String::class.java,
        )

        jdbcTemplate.execute("SET REFERENTIAL_INTEGRITY FALSE")
        try {
            tableNames.forEach { tableName ->
                jdbcTemplate.execute("DELETE FROM $tableName")
            }
        } finally {
            jdbcTemplate.execute("SET REFERENTIAL_INTEGRITY TRUE")
        }
    }
}
