package com.example.app.item.api

import com.example.app.item.application.dto.CreateItemRequest
import com.example.app.item.application.dto.ItemResponse
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.responses.ApiResponse
import io.swagger.v3.oas.annotations.tags.Tag

@Tag(name = "Item")
interface ItemApi {
    @Operation(summary = "item 생성")
    @ApiResponse(responseCode = "201", description = "생성 성공")
    fun createItem(request: CreateItemRequest): ItemResponse

    @Operation(summary = "item 조회")
    @ApiResponse(responseCode = "200", description = "조회 성공")
    fun getItem(id: Long): ItemResponse
}
