import java.io.RandomAccessFile

plugins {
    kotlin("jvm") version "2.3.21"
    kotlin("plugin.spring") version "2.3.21"
    kotlin("plugin.jpa") version "2.3.21"
    id("org.springframework.boot") version "4.1.0"
}

group = "com.example"
version = "0.1.0-SNAPSHOT"

val jvmVersion = 25

java {
    toolchain {
        languageVersion.set(JavaLanguageVersion.of(jvmVersion))
    }
}

kotlin {
    jvmToolchain(jvmVersion)
}

repositories {
    mavenCentral()
}

dependencies {
    implementation(platform("org.springframework.boot:spring-boot-dependencies:4.1.0"))
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.flywaydb:flyway-database-postgresql")
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:3.0.3")
    implementation("com.fasterxml.jackson.module:jackson-module-kotlin")
    runtimeOnly("org.postgresql:postgresql")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.boot:spring-boot-webmvc-test")
    testImplementation("org.jetbrains.kotlin:kotlin-test-junit5")
    testImplementation("io.kotest:kotest-runner-junit5:6.1.1")
    testImplementation("io.kotest:kotest-assertions-core:6.1.1")
    testImplementation("io.kotest:kotest-extensions-spring:6.1.1")
    testImplementation("io.mockk:mockk:1.14.7")
    testImplementation("com.lemonappdev:konsist:0.18.1")
    testRuntimeOnly("com.h2database:h2")
}

tasks.withType<Test> {
    useJUnitPlatform()
    // Architecture tests read source text, so comment-only edits must rerun them.
    inputs.dir("src/main/kotlin")
    inputs.dir("src/test/fixtures")
    inputs.files("openapi.json")
    systemProperty("updateOpenApi", project.hasProperty("updateOpenApi").toString())
    // Print assertion messages (they include how to fix) in the console.
    testLogging {
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
        events("failed")
    }
}

/** Two test runs at once in this folder would write over each other's classes and results, so the second one waits. */
abstract class OneTestRun : BuildService<OneTestRun.Params>, AutoCloseable {
    interface Params : BuildServiceParameters {
        val lockFile: RegularFileProperty
    }

    private val file = RandomAccessFile(parameters.lockFile.get().asFile.apply { parentFile.mkdirs() }, "rw")

    fun waitForTurn() {
        if (file.channel.tryLock() != null) return
        println("Another test run is going on in this folder. Waiting for it to end.")
        file.channel.lock()
    }

    /** Gradle calls this after the last test task, also when one failed. Closing the file gives the turn to the next run. */
    override fun close() = file.close()
}

val oneTestRun =
    gradle.sharedServices.registerIfAbsent("oneTestRun", OneTestRun::class) {
        parameters.lockFile.set(layout.projectDirectory.file(".gradle/test-run.lock"))
    }
val waitForOtherTestRun =
    tasks.register("waitForOtherTestRun") {
        val turn = oneTestRun
        usesService(turn)
        doLast { turn.get().waitForTurn() }
    }
tasks.withType<Test>().configureEach {
    usesService(oneTestRun)
    dependsOn(waitForOtherTestRun)
}
// Compiling comes after the wait too. A build without tests, such as bootRun, does not wait.
tasks.configureEach {
    if (name != "waitForOtherTestRun") mustRunAfter(waitForOtherTestRun)
}
