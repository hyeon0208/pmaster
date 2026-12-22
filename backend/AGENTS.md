# Backend Instructions

Before you start, read `docs/experts/backend.md` and, if it is there, `product/experts/backend.md` (paths from the project root), and work from that viewpoint.

## Scope

This package is a Kotlin and Spring Boot API. It uses Spring MVC, JPA, PostgreSQL, Flyway, Bean Validation, OpenAPI, Kotest and MockK by default.

## Required Reading

Before a change, read `../product/PRODUCT.md`, `../PLAN.md`, `../TASKS.md` and the matching `../docs/reference-code/backend/spring-boot/**/[CONTEXT]_guidelines.md`.

## Architecture

Under each domain's top-level package, keep `api`, `application`, `domain` and `infrastructure`. `support` holds only technical shared code that other services could use as is. Services own use cases and transactions. Spring Data JPA repositories live in `infrastructure`, with no wrapper or adapter around them.

`XxxApi` holds only Swagger API spec annotations; the `XxxController` implementation holds Spring MVC annotations and HTTP handling. DTOs live in each domain's `application.dto`, named `XxxRequest` for requests and `XxxResponse` for responses. The controller passes the request DTO to the service, and the service returns the response DTO. Do not expose entities as API DTOs, and do not add Command/Query/Result conversion layers that are not needed.

Do not nest requests and responses inside a generic DTO, or gather types with different responsibilities in `Models.kt` or `Dtos.kt`. The factory that turns an entity or domain object into a response DTO goes in the DTO's `companion object`: `from` for one argument, `of` for two or more. Do not write conversion methods inside services. By default an entity owns both its domain rules and its persisted state and extends `BaseEntity`. When size and rule complexity really grow enough to need a split, propose the options with reasons and get approval first.

Name read services `XxxReadService` without a class-level `@Transactional`; put `@Transactional(readOnly = true)` only on methods that really need a read transaction. Name write services `XxxWriteService` with a class-level `@Transactional`. Do not create service interfaces.

Exception: a flow that calls an outside service (a payment, for example) does not hold a transaction during the call, so its service has no class-level `@Transactional`. A short transaction marks the target in progress, the call runs outside any transaction, and a second short transaction checks the conditions again and confirms. If they no longer hold, cancel the outside effect; if the result is unknown, leave it marked to be checked. Put each short transaction in another bean's method: a call to a method of the same class does not go through the proxy that starts the transaction.

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| Get the current time from the injected `Clock` (no direct `now()` or `currentTimeMillis()` calls) | Konsist test, `./gradlew test` | `src/test/kotlin/.../architecture/ArchitectureRules.kt` |
| One public top-level type per file (sealed subtypes in the same file are the exception) | Konsist test | same file |
| Controllers do not depend on repositories | Konsist test | same file |
| No TODO or FIXME comments in `src/main` | Konsist test | same file |
| When the API changes, update `openapi.json` with it | `OpenApiContractTest`, `./gradlew test` | `src/test/kotlin/.../support/openapi/` |

Each rule has a test that fails on a violation fixture (`src/test/fixtures/architecture/`). Add new rules the same way, and move the sentence of an enforced rule into this table.

## Operations

Convert every API exception the same way in `@RestControllerAdvice`. Write operational logs as structured logs, without sensitive data or PII. Validate only at input and external boundaries.

Confirm the JVM version with the person before implementing and record it in `../PLAN.md`. Update `jvmVersion` in `build.gradle.kts`, the Docker build and runtime images, and the GitHub Actions Java version together. Check Gradle, Kotlin and Spring Boot compatibility against Context7 or the official docs.

## Configuration

When there is a Spring Boot backend, confirm the production profile names and the default active profile with the person during initialization. Always keep the `test` profile, and remove the template's example profiles that were not chosen. `application.yml` holds only settings shared by every profile; per-environment differences go in `application-<profile>.yml`. The template's default examples are `local`, `dev`, `prod` and `test` in the test resources.

Reference environment variables only for secrets and for values that change per deployment and must be adjustable without a redeploy. Fixed values that are the same everywhere stay in YAML. Only the local environment may have safe default DB values; external connection values for `dev` and `prod` must fail when missing. Record externally injected values in the root `.env.example`, and never add the real root `.env` to Git.

Only the `test` profile turns on SQL debugging: `org.hibernate.SQL` at `DEBUG`, `org.hibernate.orm.jdbc.bind` at `TRACE`, and `hibernate.format_sql` enabled. Do not add these log settings to `local`, `dev` or `prod`.

## Service-specific Extensions

API prefix, authentication, per-domain concurrency, data retention and provider-specific runtime values follow `../PLAN.md` and `../product/PRODUCT.md`. Do not add Spring Security, caching or messaging before a real need is approved.

## Data and Tests

- Storage follows the data's queries, integrity rules and update boundaries: fields queried, constrained or updated on their own get columns or tables; JSON only for a document read and written whole.
- Every behavior has a test, and every test would catch a real regression.

## Verification

Verify behavior with given-when-then in Kotest `BehaviorSpec`. Controller tests extend `BaseControllerTest` and service tests that use the DB extend `BaseServiceTest`, so they share the same Spring profile, Clock and DB cleanup. Name non-null lookups `getXxx` and nullable lookups `findXxx`, and give methods short names that say what they actually do rather than abstract verbs. Run `./gradlew test`.
