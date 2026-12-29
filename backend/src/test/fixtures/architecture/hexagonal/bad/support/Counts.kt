package com.acme.domain.support

import org.springframework.jdbc.core.JdbcTemplate

val rowCount = JdbcTemplate().fetchSize
