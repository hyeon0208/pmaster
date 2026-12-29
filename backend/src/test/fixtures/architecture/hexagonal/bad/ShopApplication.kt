package com.acme.domain

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.jdbc.core.JdbcTemplate

@SpringBootApplication
class ShopApplication

fun fetchNow(): Int = 1

val orders = JdbcTemplate()
