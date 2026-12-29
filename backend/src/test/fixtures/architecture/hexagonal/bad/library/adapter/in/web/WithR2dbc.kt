package com.acme.domain.library.adapter.`in`.web

import io.r2dbc.spi.ConnectionFactory

class WithR2dbc(
    private val database: ConnectionFactory,
)
