package com.example.projecttemp.health.api

import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.shouldBe

class HealthControllerTest : BehaviorSpec({
    given("상태 확인 요청이 있을 때") {
        val controller = HealthController()

        `when`("상태를 조회하면") {
            val response = controller.health()

            then("정상 상태를 반환한다") {
                response.status shouldBe "ok"
            }
        }
    }
})
