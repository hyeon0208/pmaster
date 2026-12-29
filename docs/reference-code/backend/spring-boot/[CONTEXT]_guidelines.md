# Spring Boot Stack Context
<!-- updated: 2026-12-29 -->

- Baseline: Spring Boot 4.1, Kotlin 2.3, Java 25 (checked 2026-12-01, source https://docs.spring.io/spring-boot/system-requirements.html, https://docs.spring.io/spring-boot/reference/features/kotlin.html)

This folder is the reference for the Kotlin and Spring Boot backend. `scripts/verify` compares the versions declared in `backend/build.gradle.kts` (Spring Boot plugin and BOM, Kotlin plugin, Java toolchain) with the baseline above, down to major.minor. When you raise a version, check that the guides below still hold for it, then update the baseline line.

The API uses Spring MVC, JPA, PostgreSQL, Flyway, Bean Validation, OpenAPI, Kotest and MockK by default. Do not add Spring Security, caching or messaging before a real need is approved.

Sub-guides: `api`, `application` (`dto`), `domain`, `infrastructure`, `support`, `testing`, `example-domain`.

Comments say only why (an outside constraint, the reason for a bug workaround). Do not write comments that describe what the code does (review rule). A check blocks TODO and FIXME.

## Packages

Under each domain's top-level package, keep `api`, `application`, `domain` and `infrastructure`. `support` holds only technical shared code that other services could use as is. No controller, service, entity or repository goes there.

## Commands

Run them in `backend/`. An acceptance `verify` command starts in the project root: put `cd backend && ` before the command there.

| Need | Command |
|---|---|
| Every test, with the enforced rules and the API contract below (what `scripts/verify` runs) | `./gradlew test --no-daemon` |
| One spec, also in an acceptance `verify` command | `./gradlew test --tests <fully qualified class name>` (no wildcards, see `testing`) |
| Write `openapi.json` again after an endpoint or DTO changed (`OpenApiContractTest` fails until then) | `./gradlew test -PupdateOpenApi --no-daemon` |

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| Get the current time from the injected `Clock` (no direct `now()` or `currentTimeMillis()` calls) | Konsist test, `./gradlew test` | `src/test/kotlin/.../architecture/ArchitectureRules.kt` |
| One public top-level type per file (sealed subtypes in the same file are the exception) | Konsist test | same file |
| Controllers do not depend on repositories | Konsist test | same file |
| No TODO or FIXME comments in `src/main` | Konsist test | same file |
| Every file is in a folder of the structure in Packages, with a `package` that matches; controllers, services, entities and repositories are in the folder of their role | Konsist test | `StructureTest.kt`, `FolderRules.kt` in the same folder |
| When the API changes, update `openapi.json` with it | `OpenApiContractTest`, `./gradlew test` | `src/test/kotlin/.../support/openapi/` |

These tests are protected: fix the code, do not edit them to pass. Each rule has a test that fails on a violation fixture (`src/test/fixtures/architecture/`). Add new rules the same way, and move the sentence of an enforced rule into this table.

## Versions

Confirm the JVM version with the person before implementing and record it in `PLAN.md`. Update `jvmVersion` in `build.gradle.kts`, the Docker build and runtime images, and the GitHub Actions Java version together. Check Gradle, Kotlin and Spring Boot compatibility against Context7 or the official docs.

## Configuration

Confirm the production profile names and the default active profile with the person during initialization. Always keep the `test` profile, and remove the template's example profiles that were not chosen. `application.yml` holds only settings shared by every profile; per-environment differences go in `application-<profile>.yml`. The template's default examples are `local`, `dev`, `prod` and `test` in the test resources.

Reference environment variables only for secrets and for values that change per deployment and must be adjustable without a redeploy. Fixed values that are the same everywhere stay in YAML. Only the local environment may have safe default DB values; external connection values for `dev` and `prod` must fail when missing.

Only the `test` profile turns on SQL debugging: `org.hibernate.SQL` at `DEBUG`, `org.hibernate.orm.jdbc.bind` at `TRACE`, and `hibernate.format_sql` enabled. Do not add these log settings to `local`, `dev` or `prod`.
