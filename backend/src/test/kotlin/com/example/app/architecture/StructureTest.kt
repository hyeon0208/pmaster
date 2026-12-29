package com.example.app.architecture

import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.collections.shouldBeEmpty

class StructureTest : BehaviorSpec() {
    init {
        given("실제 main 코드") {
            val scope = ArchitectureRules.scope(ArchitectureRules.MAIN)
            then("파일마다 이 프로젝트의 폴더 구조에서 정한 자리에 있다") { FeatureLayered.misplacedFiles(scope).shouldBeEmpty() }
        }
    }
}
