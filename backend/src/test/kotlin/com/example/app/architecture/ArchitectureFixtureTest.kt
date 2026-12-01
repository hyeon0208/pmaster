package com.example.app.architecture

import com.lemonappdev.konsist.api.container.KoScope
import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.collections.shouldBeEmpty
import io.kotest.matchers.collections.shouldHaveSize
import io.kotest.matchers.string.shouldContain

class ArchitectureFixtureTest : BehaviorSpec() {
    private fun fixture(rule: String, kind: String) = ArchitectureRules.scope("src/test/fixtures/architecture/$rule/$kind")

    private fun check(rule: String, expectedBad: Int, fix: String, run: (KoScope) -> List<String>) {
        given("규칙 $rule") {
            then("위반 fixture를 모두 잡고 메시지에 고칠 방법이 있다") {
                val found = run(fixture(rule, "bad"))
                found shouldHaveSize expectedBad
                found.forEach { it shouldContain fix }
            }
            then("통과 fixture에는 위반이 없다") { run(fixture(rule, "good")).shouldBeEmpty() }
        }
    }

    init {
        check("direct-time", 3, "Inject `java.time.Clock`", ArchitectureRules::directTimeCalls)
        check("top-level", 1, "Move each type", ArchitectureRules::multipleTopLevelTypes)
        check("controller-repository", 2, "Call a XxxReadService", ArchitectureRules::controllerUsesRepository)
        check("todo", 2, "Resolve it now", ArchitectureRules::todoComments)
    }
}
