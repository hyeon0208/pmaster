package com.acme.service.domain

import org.springframework.data.jpa.repository.JpaRepository

interface JpaOrderRepository : JpaRepository<OrderEntity, Long>
