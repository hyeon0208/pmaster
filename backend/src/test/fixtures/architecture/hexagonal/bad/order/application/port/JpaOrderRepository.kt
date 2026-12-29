package com.acme.domain.order.application.port

import org.springframework.data.jpa.repository.JpaRepository

interface JpaOrderRepository : JpaRepository<OrderEntity, Long>
