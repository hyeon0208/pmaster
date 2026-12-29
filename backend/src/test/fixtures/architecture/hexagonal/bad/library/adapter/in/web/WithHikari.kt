package com.acme.domain.library.adapter.`in`.web

import com.zaxxer.hikari.HikariDataSource

class WithHikari(
    private val database: HikariDataSource,
)
