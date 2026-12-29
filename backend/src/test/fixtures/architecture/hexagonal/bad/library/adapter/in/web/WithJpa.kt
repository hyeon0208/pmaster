package com.acme.domain.library.adapter.`in`.web

import org.springframework.data.jpa.repository.JpaRepository

class WithJpa(
    private val database: JpaRepository,
)
