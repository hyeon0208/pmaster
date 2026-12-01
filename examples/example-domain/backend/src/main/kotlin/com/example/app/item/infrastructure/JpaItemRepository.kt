package com.example.app.item.infrastructure

import com.example.app.item.domain.ItemEntity
import org.springframework.data.jpa.repository.JpaRepository

interface JpaItemRepository : JpaRepository<ItemEntity, Long>
