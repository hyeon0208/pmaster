package com.example.projecttemp.health.api

import com.example.projecttemp.health.application.dto.HealthResponse
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag

@Tag(name = "Health")
interface HealthApi {
    @Operation(summary = "상태 확인")
    fun health(): HealthResponse
}
