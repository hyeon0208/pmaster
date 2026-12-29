package com.acme.service.repository

import org.springframework.data.jpa.repository.JpaRepository

interface JpaOrderRepository : JpaRepository<OrderEntity, Long>
