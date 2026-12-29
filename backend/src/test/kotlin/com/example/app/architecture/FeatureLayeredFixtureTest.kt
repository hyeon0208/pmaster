package com.example.app.architecture

import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.collections.shouldBeEmpty
import io.kotest.matchers.collections.shouldHaveSize
import io.kotest.matchers.string.shouldContain

class FeatureLayeredFixtureTest : BehaviorSpec() {
    private fun misplaced(kind: String) =
        FeatureLayered.misplacedFiles(ArchitectureRules.scope("src/test/fixtures/architecture/feature-layered/$kind"))

    /** Each misplaced file of the bad fixture and what its message tells to do. */
    private val fixes =
        mapOf(
            "Discount.kt" to "Move it to <feature>/{api, application, domain, infrastructure}/",
            "domain/Money.kt" to "Move it to <feature>/{api, application, domain, infrastructure}/",
            "domain/price/Tax.kt" to "Move it to <feature>/{api, application, domain, infrastructure}/",
            "order/OrderPrices.kt" to "Move it to <feature>/{api, application, domain, infrastructure}/",
            "order/helper/OrderNumbers.kt" to "Move it to <feature>/{api, application, domain, infrastructure}/",
            "order/domain/OrderController.kt" to "Move it to <feature>/api/",
            "order/domain/OrderPageController.kt" to "Move it to <feature>/api/",
            "order/api/OrderWriteService.kt" to "Move it to <feature>/application/",
            "order/application/OrderEntity.kt" to "Move it to <feature>/domain/",
            "order/domain/JpaOrderRepository.kt" to "Move it to <feature>/infrastructure/",
            "order/application/OrderSearchRepository.kt" to "Move it to <feature>/infrastructure/",
            "service/PaymentWriteService.kt" to "Move it to <feature>/application/",
            "support/order/CartController.kt" to "Move it to <feature>/api/",
            "order/domain/OrderName.kt" to "Write `package com.acme.service.order.domain`",
        )

    init {
        given("기능별 + 역할별 구조") {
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
