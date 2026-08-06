package com.example.projecttemp.support.test

import io.kotest.core.spec.IsolationMode
import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.core.test.TestCase
import java.time.Clock
import java.time.Instant
import java.time.ZoneId
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Import
import org.springframework.context.annotation.Primary
import org.springframework.test.context.ActiveProfiles

@SpringBootTest
@ActiveProfiles("test")
@Import(BaseServiceTest.TestClockConfiguration::class)
abstract class BaseServiceTest : BehaviorSpec() {
    @Autowired
    private lateinit var databaseCleaner: DatabaseCleaner

    override fun isolationMode() = IsolationMode.InstancePerRoot

    override suspend fun beforeTest(testCase: TestCase) {
        databaseCleaner.clean()
    }

    @TestConfiguration(proxyBeanMethods = false)
    class TestClockConfiguration {
        @Bean
        @Primary
        fun testClock(): Clock =
            Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneId.of("Asia/Seoul"))
    }
}
