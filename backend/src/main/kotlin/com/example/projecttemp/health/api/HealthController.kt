package com.example.projecttemp.health.api

import com.example.projecttemp.health.application.dto.HealthResponse
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/v1/health")
class HealthController : HealthApi {
    @GetMapping
    override fun health(): HealthResponse =
        HealthResponse(status = "ok")
}
