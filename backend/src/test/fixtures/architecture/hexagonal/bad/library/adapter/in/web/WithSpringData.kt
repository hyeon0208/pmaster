package com.acme.domain.library.adapter.`in`.web

import org.springframework.data.repository.CrudRepository

class WithSpringData(
    private val database: CrudRepository,
)
