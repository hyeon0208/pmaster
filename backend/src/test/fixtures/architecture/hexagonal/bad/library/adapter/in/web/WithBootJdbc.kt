package com.acme.domain.library.adapter.`in`.web

import org.springframework.boot.jdbc.DataSourceBuilder

class WithBootJdbc(
    private val database: DataSourceBuilder,
)
