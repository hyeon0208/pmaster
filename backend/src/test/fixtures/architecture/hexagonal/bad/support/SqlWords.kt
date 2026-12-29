package com.acme.domain.support

import org.springframework.jdbc.core.JdbcTemplate

infix fun String.countedFrom(first: Int): Int = JdbcTemplate().fetchSize + first
