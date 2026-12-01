package com.example.app.item.api

import com.example.app.item.application.ItemReadService
import com.example.app.item.application.ItemWriteService
import com.example.app.item.application.dto.CreateItemRequest
import com.example.app.item.application.dto.ItemResponse
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/v1/items")
class ItemController(
    private val itemReadService: ItemReadService,
    private val itemWriteService: ItemWriteService,
) : ItemApi {
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    override fun createItem(@RequestBody request: CreateItemRequest): ItemResponse =
        itemWriteService.createItem(request)

    @GetMapping("/{id}")
    override fun getItem(@PathVariable id: Long): ItemResponse =
        itemReadService.getItem(id)
}
