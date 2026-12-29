package com.acme.domain.library.adapter.`in`.web

import org.springframework.orm.jpa.JpaTransactionManager

class WithOrm(
    private val database: JpaTransactionManager,
)
