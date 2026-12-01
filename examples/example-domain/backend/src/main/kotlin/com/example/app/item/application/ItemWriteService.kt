package com.example.app.item.application

import com.example.app.item.application.dto.CreateItemRequest
import com.example.app.item.application.dto.ItemResponse
import com.example.app.item.domain.ItemEntity
import com.example.app.item.infrastructure.JpaItemRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class ItemWriteService(
    private val itemRepository: JpaItemRepository,
) {
    fun createItem(request: CreateItemRequest): ItemResponse =
        ItemResponse.from(itemRepository.save(ItemEntity(name = request.name)))
}
