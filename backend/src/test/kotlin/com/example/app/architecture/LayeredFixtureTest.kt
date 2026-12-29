package com.example.app.architecture

import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.collections.shouldBeEmpty
import io.kotest.matchers.collections.shouldHaveSize
import io.kotest.matchers.string.shouldContain

class LayeredFixtureTest : BehaviorSpec() {
    private fun misplaced(kind: String) =
        Layered.misplacedFiles(ArchitectureRules.scope("src/test/fixtures/architecture/layered/$kind"))

    /** Each misplaced file of the bad fixture and what its message tells to do. */
    private val fixes =
        mapOf(
            "Discount.kt" to "Move it to {controller, service, repository, domain, dto}/",
            "order/OrderPrices.kt" to "Move it to {controller, service, repository, domain, dto}/",
            "util/OrderNumbers.kt" to "Move it to {controller, service, repository, domain, dto}/",
            "order/controller/CartController.kt" to "Move it to controller/",
            "service/OrderController.kt" to "Move it to controller/",
            "service/OrderPageController.kt" to "Move it to controller/",
            "controller/OrderWriteService.kt" to "Move it to service/",
            "dto/OrderEntity.kt" to "Move it to domain/",
            "domain/JpaOrderRepository.kt" to "Move it to repository/",
            "service/OrderSearchRepository.kt" to "Move it to repository/",
            "support/order/PaymentWriteService.kt" to "Move it to service/",
            "domain/OrderName.kt" to "Write `package com.acme.service.domain`",
        )

    init {
        given("역할별 구조") {
            then("자리가 틀린 파일을 모두 잡고 고칠 방법을 말한다") {
                val found = misplaced("bad")
                found shouldHaveSize fixes.size
                fixes.forEach { (file, fix) ->
                    found.single { it.substringBefore(": ").endsWith("/bad/$file") } shouldContain fix
                }
            }
            then("바르게 둔 파일, 하위 폴더, support의 공통 코드, 시작 클래스는 잡지 않는다") { misplaced("good").shouldBeEmpty() }
        }
    }
}
