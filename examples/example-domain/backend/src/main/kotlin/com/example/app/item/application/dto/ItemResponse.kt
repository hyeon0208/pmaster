package com.example.app.item.application.dto

import com.example.app.item.domain.ItemEntity

data class ItemResponse(
    val id: Long,
    val name: String,
) {
    companion object {
        fun from(item: ItemEntity): ItemResponse =
            ItemResponse(id = item.id, name = item.name)
    }
}
