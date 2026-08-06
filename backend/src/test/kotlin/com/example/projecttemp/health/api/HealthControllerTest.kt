package com.example.projecttemp.health.api

import com.example.projecttemp.support.test.BaseControllerTest
import org.springframework.test.web.servlet.get

class HealthControllerTest : BaseControllerTest() {
    init {
        given("상태 확인 요청이 있을 때") {
            `when`("상태를 조회하면") {
                then("정상 상태를 반환한다") {
                    mockMvc.get("/api/v1/health").andExpect {
                        status { isOk() }
                        jsonPath("$.status") { value("ok") }
                    }
                }
            }
        }
    }
}
