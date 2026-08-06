# Backend Instructions

## Scope

이 패키지는 Kotlin과 Spring Boot 기반 API다. Spring MVC, JPA, PostgreSQL, Flyway, Bean Validation, OpenAPI, Kotest, MockK를 기본으로 사용한다.

## Required Reading

변경 전 `../PRODUCT.md`, `../PLAN.md`, `../TASKS.md`와 관련 `../docs/reference-code/backend/**/[CONTEXT]_guidelines.md`를 읽는다.

## Architecture

도메인별 최상위 패키지 아래에 `api`, `application`, `domain`, `infrastructure`를 둔다. `support`에는 기술 공통 코드만 둔다. Controller는 HTTP 경계만 담당하고 Repository를 직접 호출하지 않는다. Service는 유스케이스와 트랜잭션을 담당한다. Spring Data JPA Repository는 `infrastructure`에 두고 별도 wrapper나 adapter를 만들지 않는다.

Request DTO는 Controller에서 Service로 전달하고 Service는 Response DTO를 반환한다. Entity를 API DTO로 노출하지 않고, 불필요한 Command/Query/Result 변환 계층을 만들지 않는다. 각 주요 top-level 타입은 독립 파일에 둔다.

## Operations

모든 API 예외는 `@RestControllerAdvice`에서 일관되게 변환한다. 운영 로그는 한국어 구조화 로그로 남기고 민감 정보와 PII를 기록하지 않는다. 현재 시각은 주입된 `Clock`을 사용한다. 입력과 외부 경계에서만 검증한다.

JVM 버전은 구현 전에 사용자에게 확인하고 `../PLAN.md`에 기록한다. `build.gradle.kts`의 `jvmVersion`, Docker의 build/runtime 이미지, GitHub Actions의 Java 버전을 함께 갱신한다. Gradle, Kotlin, Spring Boot의 호환성은 Context7 또는 공식 문서로 확인한다.

## Service-specific Extensions

API prefix, 인증, 도메인별 동시성, 데이터 보존과 공급자별 런타임 값은 `../PLAN.md`와 `../PRODUCT.md`를 따른다. Spring Security, 캐시, 메시징은 실제 요구가 승인되기 전 추가하지 않는다.

## Verification

Kotest `BehaviorSpec`의 given-when-then으로 동작을 검증하고 `./gradlew test`를 실행한다.
