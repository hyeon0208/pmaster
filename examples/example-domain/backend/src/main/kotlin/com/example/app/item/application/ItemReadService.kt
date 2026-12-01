package com.example.app.item.application

import com.example.app.item.application.dto.ItemResponse
import com.example.app.item.infrastructure.JpaItemRepository
import com.example.app.support.error.BusinessException
import com.example.app.support.error.ErrorCode
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class ItemReadService(
    private val itemRepository: JpaItemRepository,
) {
    @Transactional(readOnly = true)
    fun getItem(id: Long): ItemResponse =
        itemRepository.findById(id)
            .map(ItemResponse::from)
            .orElseThrow { BusinessException(ErrorCode.ITEM_NOT_FOUND) }
}
