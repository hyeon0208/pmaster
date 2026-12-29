package com.acme.domain.order.adapter.out.db

import org.springframework.data.jpa.repository.JpaRepository

interface JpaOrderRepository : JpaRepository<OrderEntity, Long>
