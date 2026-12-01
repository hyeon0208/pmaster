package com.example.app.architecture

import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.collections.shouldBeEmpty
import io.kotest.matchers.ints.shouldBeGreaterThan

class ArchitectureTest : BehaviorSpec() {
    init {
        given("실제 main 코드") {
            val scope = ArchitectureRules.scope(ArchitectureRules.MAIN)
            then("읽을 파일이 있다") { scope.files.size shouldBeGreaterThan 0 }
            then("시각을 직접 호출하지 않는다") { ArchitectureRules.directTimeCalls(scope).shouldBeEmpty() }
            then("파일마다 공개 top-level 타입이 하나다") { ArchitectureRules.multipleTopLevelTypes(scope).shouldBeEmpty() }
            then("Controller가 Repository에 의존하지 않는다") { ArchitectureRules.controllerUsesRepository(scope).shouldBeEmpty() }
            then("TODO·FIXME 주석이 없다") { ArchitectureRules.todoComments(scope).shouldBeEmpty() }
        }
    }
}
