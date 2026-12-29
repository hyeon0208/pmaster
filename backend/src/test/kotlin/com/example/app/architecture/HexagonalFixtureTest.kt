package com.example.app.architecture

import io.kotest.assertions.withClue
import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.collections.shouldBeEmpty
import io.kotest.matchers.collections.shouldContainExactlyInAnyOrder
import io.kotest.matchers.string.shouldContain

class HexagonalFixtureTest : BehaviorSpec() {
    private fun fixture(kind: String) = ArchitectureRules.scope("src/test/fixtures/architecture/hexagonal/$kind")

    private fun fileOf(violation: String) = violation.substringBefore(": ").substringAfter("/bad/")

    private val anyFolder = "Move it to <feature>/{domain, application, adapter/in, adapter/out}/"

    /** Each misplaced file of the bad fixture and what its message tells to do. */
    private val places =
        mapOf(
            "Discount.kt" to anyFolder,
            "order/OrderPrices.kt" to anyFolder,
            "order/adapter/OrderLinks.kt" to anyFolder,
            "order/helper/OrderNumbers.kt" to anyFolder,
            "order/api/OrderPage.kt" to anyFolder,
            "order/application/OrderController.kt" to "Move it to <feature>/adapter/in/",
            "support/order/CartController.kt" to "Move it to <feature>/adapter/in/",
            "order/adapter/in/web/OrderWriteService.kt" to "Move it to <feature>/application/",
            "order/domain/OrderEntity.kt" to "Move it to <feature>/adapter/out/",
            "order/application/port/JpaOrderRepository.kt" to "Move it to <feature>/adapter/out/",
            "order/adapter/in/web/OrderName.kt" to "Write `package com.acme.domain.order.adapter.`in`.web`",
        )

    private val port = "Put it behind an interface in <feature>/application/port/ and implement that in <feature>/adapter/out/"
    private val service = "Call a service in <feature>/application/"

    /** Each file of the bad fixture that uses what it must not: the name in its message and what the message tells to do. */
    private val uses =
        mapOf(
            "jdbc/domain/Jdbc.kt" to ("java.sql.Connection" to port),
            "jdbc/application/JdbcOrders.kt" to ("org.springframework.jdbc.core.JdbcTemplate" to port),
            "paging/application/port/OrderPages.kt" to ("org.springframework.data.domain.Page" to port),
            "http/application/PaymentCalls.kt" to ("java.net.http.HttpClient" to port),
            "http/domain/Status.kt" to ("org.springframework.http.HttpStatus" to port),
            "sdk/application/PaymentSdk.kt" to ("com.payments.sdk.PaymentClient" to port),
            "star/application/AllOfWeb.kt" to ("org.springframework.web.client" to port),
            "alias/domain/Renamed.kt" to ("jakarta.persistence.Column" to port),
            "links/application/OrderSaver.kt" to ("com.acme.domain.links.adapter.out.db.DbOrderStore" to port),
            "links/domain/OrderAnswer.kt" to ("com.acme.domain.links.adapter.in.web.dto.OrderResponse" to port),
            "links/domain/OrderStart.kt" to ("com.acme.domain.ShopApplication" to port),
            "upward/domain/OrderRules.kt" to ("com.acme.domain.upward.application.OrderWriteService" to "Move this class to <feature>/application/"),
            "service/domain/OrderSteps.kt" to ("org.springframework.stereotype.Component" to port),
            "shared/application/Audited.kt" to ("com.acme.domain.support.domain.BaseEntity" to port),
            "shared/domain/Handler.kt" to ("com.acme.domain.support.error.GlobalExceptionHandler" to port),
            "support/error/ErrorCode.kt" to ("org.springframework.http.HttpStatus" to port),
            "support/error/BusinessException.kt" to ("org.springframework.http.HttpStatus" to port),
            "named/application/WebByFullName.kt" to ("org.springframework.web.client.RestClient" to port),
            "named/domain/LinkByFullName.kt" to ("com.acme.domain.named.adapter.out.db.DbOrderStore" to port),
            "named/adapter/in/web/PortByFullName.kt" to ("com.acme.domain.named.application.port.OrderStore" to service),
            "named/application/HttpByFullName.kt" to ("okhttp3.OkHttpClient" to port),
            "named/application/PaymentByFullName.kt" to ("kr.toss.sdk.TossClient" to port),
            "named/domain/FilesByFullName.kt" to ("software.amazon.awssdk.services.s3.S3Client" to port),
            "named/domain/AddressByFullName.kt" to ("java.net.URI" to port),
            "named/application/FunctionOfAdapter.kt" to ("com.acme.domain.named.adapter.out.db.saveNow" to port),
            "named/application/FunctionOfLibrary.kt" to ("org.springframework.boot.runApplication" to port),
            "named/application/InText.kt" to ("org.springframework.web.client.RestClient" to port),
            "named/application/InLongText.kt" to ("org.springframework.web.client.RestClient" to port),
            "named/application/OverLines.kt" to ("org.springframework.web.client.RestClient" to port),
            "named/application/AfterQuote.kt" to ("java.sql.Connection" to port),
            "shared/domain/AllOfErrors.kt" to ("com.acme.domain.support.error" to "each imported by name"),
            "sideways/adapter/in/web/ShortcutToDb.kt" to ("com.acme.domain.sideways.adapter.out.db.DbOrderStore" to service),
            "sideways/adapter/in/web/ShortcutToPort.kt" to ("com.acme.domain.sideways.application.port.OrderStore" to service),
            "sideways/adapter/out/db/OrderFromWeb.kt" to ("com.acme.domain.sideways.adapter.in.web.dto.OrderResponse" to "Pass domain objects"),
            "direct/adapter/in/web/OrdersFromJpa.kt" to ("jakarta.persistence.EntityManager" to service),
            "direct/adapter/in/web/OrdersFromJdbc.kt" to ("org.springframework.jdbc.core.simple.JdbcClient" to service),
            "direct/adapter/in/web/OrdersFromQuerydsl.kt" to ("com.querydsl.jpa.impl.JPAQueryFactory" to service),
            "direct/adapter/in/web/OrdersFromDataJdbc.kt" to ("org.springframework.data.jdbc.core.JdbcAggregateTemplate" to service),
            "direct/adapter/in/web/OrdersThroughSupport.kt" to ("com.acme.domain.support.db.Sql" to service),
            "foreign/adapter/in/web/Refunds.kt" to ("com.acme.domain.payment.application.refund.port.RefundStore" to service),
            "foreign/adapter/out/db/PaymentRows.kt" to ("com.acme.domain.payment.adapter.out.db.JpaPaymentRepository" to service),
            "support/order/OrderPlacer.kt" to ("com.acme.domain.order.application.placeOrder" to "Move this class to the feature that needs it"),
            "foreign/application/PaymentSaver.kt" to ("com.acme.domain.payment.application.port.PaymentStore" to service),
            "foreign/adapter/out/db/PaymentCopy.kt" to ("com.acme.domain.payment.application.port" to service),
            "support/order/OrderFinder.kt" to ("com.acme.domain.order.adapter.out.db.DbOrderStore" to "Move this class to the feature that needs it"),
            "star/domain/AllOfSupport.kt" to ("com.acme.domain.support" to "each imported by name"),
            "star/application/AllOfSupport.kt" to ("com.acme.domain.support" to "each imported by name"),
            "star/adapter/in/web/AllOfSupport.kt" to ("com.acme.domain.support.SharedSql" to service),
            "links/application/OrderFetch.kt" to ("com.acme.domain.fetchNow" to port),
            "links/domain/OrderFetchInFull.kt" to ("com.acme.domain.fetchNow" to port),
            "direct/adapter/in/web/OrdersThroughRows.kt" to ("com.acme.domain.support.db.Rows" to service),
            "direct/adapter/in/web/OrdersThroughReports.kt" to ("com.acme.domain.support.report.Reports" to service),
            "library/adapter/in/web/WithJpa.kt" to ("org.springframework.data.jpa.repository.JpaRepository" to service),
            "library/adapter/in/web/WithSpringData.kt" to ("org.springframework.data.repository.CrudRepository" to service),
            "library/adapter/in/web/WithSql.kt" to ("java.sql.Connection" to service),
            "library/adapter/in/web/WithPool.kt" to ("javax.sql.DataSource" to service),
            "library/adapter/in/web/WithHikari.kt" to ("com.zaxxer.hikari.HikariDataSource" to service),
            "library/adapter/in/web/WithHibernate.kt" to ("org.hibernate.Session" to service),
            "library/adapter/in/web/WithJooq.kt" to ("org.jooq.DSLContext" to service),
            "library/adapter/in/web/WithOrm.kt" to ("org.springframework.orm.ObjectRetrievalFailureException" to service),
            "star/adapter/in/web/CountInText.kt" to ("com.acme.domain.support.rowCount" to service),
            "star/adapter/in/web/WithComment.kt" to ("com.acme.domain.support.SharedSql" to service),
            "star/adapter/in/web/WithSemicolon.kt" to ("com.acme.domain.support.SharedSql" to service),
            "star/application/AllOfSdk.kt" to ("com.acme.domain.sdk" to port),
            "links/application/OrderPay.kt" to ("com.acme.domain.sdk.pay" to port),
            "links/application/MemberOfStart.kt" to ("com.acme.domain.orders" to port),
            "direct/adapter/in/web/OrdersFromStart.kt" to ("com.acme.domain.orders" to service),
            "direct/adapter/in/web/OrdersInFull.kt" to ("com.acme.domain.support.rowCount" to service),
            "library/adapter/in/web/WithBootJdbc.kt" to ("org.springframework.boot.jdbc.DataSourceBuilder" to service),
            "library/adapter/in/web/WithPostgres.kt" to ("org.postgresql.PGConnection" to service),
            "library/adapter/in/web/WithR2dbc.kt" to ("io.r2dbc.spi.ConnectionFactory" to service),
            "star/adapter/in/web/InfixCall.kt" to ("com.acme.domain.support.countedFrom" to service),
            "named/application/AfterDollar.kt" to ("java.net.URI" to port),
            "named/application/AfterPackage.kt" to ("java.net.URI" to port),
            // These are misplaced too.
            "order/domain/OrderEntity.kt" to ("jakarta.persistence.Entity" to port),
            "order/application/OrderController.kt" to ("org.springframework.web.bind.annotation.RestController" to port),
            "order/application/port/JpaOrderRepository.kt" to ("org.springframework.data.jpa.repository.JpaRepository" to port),
        )

    init {
        given("핵심과 연결 분리 구조") {
            then("자리가 틀린 파일을 모두 잡고 고칠 방법을 말한다") {
                val found = Hexagonal.misplacedFiles(fixture("bad"))
                found.map(::fileOf) shouldContainExactlyInAnyOrder places.keys
                places.forEach { (file, fix) -> found.single { fileOf(it) == file } shouldContain fix }
            }
            then("핵심이 DB나 웹 코드를, 연결이 반대쪽을 가져다 쓰면 모두 잡고 이름과 고칠 방법을 말한다") {
                val found = Hexagonal.forbiddenUses(fixture("bad"))
                found.map(::fileOf) shouldContainExactlyInAnyOrder uses.keys
                uses.forEach { (file, expected) ->
                    val (name, fix) = expected
                    val message = found.single { fileOf(it) == file }
                    withClue(file) {
                        message shouldContain "`$name`"
                        message shouldContain fix
                    }
                }
            }
            then("핵심에 열어 둔 예외 파일이 옆의 웹 코드를 import 없이 써도 잡는다") {
                val found = Hexagonal.forbiddenUses(fixture("same-package"))
                found.map { it.substringAfter("/support/").substringBefore(". ") } shouldContainExactlyInAnyOrder
                    listOf(
                        "error/BusinessException.kt: domain code uses `com.acme.domain.support.error.GlobalExceptionHandler`",
                        "error/ErrorCode.kt: domain code uses `com.acme.domain.support.error.statusOf`",
                    )
            }
            then("핵심에 열어 둔 예외 파일이 기능의 코드를 써도 잡는다") {
                val found = Hexagonal.forbiddenUses(fixture("feature-in-support"))
                found.map { it.substringAfterLast("/support/").substringBefore(":") } shouldContainExactlyInAnyOrder listOf("error/BusinessException.kt", "error/ErrorCode.kt")
                found.forEach {
                    it shouldContain "`com.acme.domain.order.domain.OrderStatus`"
                    it shouldContain "Move this class to the feature that needs it"
                }
            }
            then("예외 파일이 옆의 웹 코드를 글 속의 짧은 이름으로 써도 잡는다") {
                Hexagonal.forbiddenUses(fixture("short-template")).single() shouldContain
                    "error/BusinessException.kt: domain code uses `com.acme.domain.support.error.defaultStatus`"
            }
            then("예외 파일이 옆의 웹 코드를 두 값 사이에 써도 잡는다") {
                Hexagonal.forbiddenUses(fixture("infix-call")).single() shouldContain
                    "error/BusinessException.kt: domain code uses `com.acme.domain.support.error.answeredWith`"
            }
            then("바르게 만든 기능은 잡지 않는다") {
                Hexagonal.misplacedFiles(fixture("good")).shouldBeEmpty()
                Hexagonal.forbiddenUses(fixture("good")).shouldBeEmpty()
            }
            then("기본 패키지가 shop처럼 짧아도 같은 이름의 값을 잡지 않는다") {
                Hexagonal.misplacedFiles(fixture("short-package")).shouldBeEmpty()
                Hexagonal.forbiddenUses(fixture("short-package")).shouldBeEmpty()
            }
        }
    }
}
