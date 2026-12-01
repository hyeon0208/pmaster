# Backend Instructions

## Scope

이 패키지는 Kotlin과 Spring Boot 기반 API다. Spring MVC, JPA, PostgreSQL, Flyway, Bean Validation, OpenAPI, Kotest, MockK를 기본으로 사용한다.

## Required Reading

변경 전 `../product/PRODUCT.md`, `../PLAN.md`, `../TASKS.md`와 관련 `../docs/reference-code/backend/spring-boot/**/[CONTEXT]_guidelines.md`를 읽는다.

## Architecture

도메인별 최상위 패키지 아래에 `api`, `application`, `domain`, `infrastructure`를 둔다. `support`에는 다른 서비스에서도 그대로 사용할 수 있는 기술 공통 코드만 둔다. Service는 유스케이스와 트랜잭션을 담당한다. Spring Data JPA Repository는 `infrastructure`에 두고 별도 wrapper나 adapter를 만들지 않는다.

`XxxApi`에는 Swagger API 명세 annotation만 두고, `XxxController` 구현체에는 Spring MVC annotation과 HTTP 처리를 둔다. DTO는 각 도메인의 `application.dto`에 두고 Request는 `XxxRequest`, Response는 `XxxResponse`로 이름 짓는다. Request DTO는 Controller에서 Service로 전달하고 Service는 Response DTO를 반환한다. Entity를 API DTO로 노출하지 않고, 불필요한 Command/Query/Result 변환 계층을 만들지 않는다.

범용 DTO 안에 Request와 Response를 중첩하거나 `Models.kt`, `Dtos.kt`에 서로 다른 책임의 타입을 모으지 않는다. Entity/Domain을 Response DTO로 변환하는 factory는 DTO의 `companion object`에 둔다. 인자가 하나면 `from`, 둘 이상이면 `of`를 사용하며 Service 내부에 변환 메서드를 만들지 않는다. Entity는 기본적으로 도메인 규칙과 영속 상태를 함께 담당하고 `BaseEntity`를 상속한다. 규모와 규칙 복잡도가 실제로 커져 분리가 필요하면 선택지와 근거를 제안한 뒤 승인받는다.

읽기 Service는 `XxxReadService`로 이름 짓고 class-level `@Transactional`을 붙이지 않는다. 실제 읽기 트랜잭션이 필요한 메서드에만 `@Transactional(readOnly = true)`를 붙인다. 쓰기 Service는 `XxxWriteService`로 이름 짓고 class-level `@Transactional`을 붙인다. Service interface는 만들지 않는다.

## Enforced Rules

| 규칙 | 강제 수단 | 위치 |
|---|---|---|
| 현재 시각은 주입된 `Clock`으로 얻는다(`now()`·`currentTimeMillis()` 직접 호출 금지) | Konsist 테스트, `./gradlew test` | `src/test/kotlin/.../architecture/ArchitectureRules.kt` |
| 파일마다 공개 top-level 타입은 하나(같은 파일의 sealed 하위 타입은 예외) | Konsist 테스트 | 같은 파일 |
| Controller는 Repository에 의존하지 않는다 | Konsist 테스트 | 같은 파일 |
| `src/main`에 TODO·FIXME 주석을 남기지 않는다 | Konsist 테스트 | 같은 파일 |
| API를 바꾸면 `openapi.json`을 함께 갱신한다 | `OpenApiContractTest`, `./gradlew test` | `src/test/kotlin/.../support/openapi/` |

규칙마다 위반 fixture(`src/test/fixtures/architecture/`)에 실패하는 테스트가 있다. 새 규칙도 같은 방식으로 더하고, 강제된 규칙 문장은 이 표로 옮긴다.

## Operations

모든 API 예외는 `@RestControllerAdvice`에서 일관되게 변환한다. 운영 로그는 구조화 로그로 남기고 민감 정보와 PII를 기록하지 않는다. 입력과 외부 경계에서만 검증한다.

JVM 버전은 구현 전에 사용자에게 확인하고 `../PLAN.md`에 기록한다. `build.gradle.kts`의 `jvmVersion`, Docker의 build/runtime 이미지, GitHub Actions의 Java 버전을 함께 갱신한다. Gradle, Kotlin, Spring Boot의 호환성은 Context7 또는 공식 문서로 확인한다.

## Configuration

Spring Boot 백엔드가 있으면 운영 프로필 이름과 기본 활성 프로필을 초기화 단계에서 사용자에게 확인한다. `test` 프로필은 항상 유지하고, 선택되지 않은 템플릿 예시 프로필은 제거한다. `application.yml`에는 모든 프로필의 공통 설정만 두며 환경별 차이는 `application-<profile>.yml`로 분리한다. 템플릿 기본 예시는 `local`, `dev`, `prod`, 테스트 리소스의 `test`다.

비밀값과 배포 환경마다 바뀌어 재배포 없이 조정해야 하는 값만 환경변수로 참조한다. 모든 환경에서 같은 고정값은 YAML에 둔다. 로컬 환경에만 안전한 기본 DB 값을 둘 수 있고 `dev`와 `prod`의 외부 연결값은 누락 시 실패해야 한다. 외부에서 주입할 값은 루트 `.env.example`에 기록하고 실제 루트 `.env`는 Git에 추가하지 않는다.

`test` 프로필에서만 SQL 디버깅을 위해 `org.hibernate.SQL`은 `DEBUG`, `org.hibernate.orm.jdbc.bind`는 `TRACE`, `hibernate.format_sql`은 활성화한다. `local`, `dev`, `prod`에는 이 로그 설정을 추가하지 않는다.

## Service-specific Extensions

API prefix, 인증, 도메인별 동시성, 데이터 보존과 공급자별 런타임 값은 `../PLAN.md`와 `../product/PRODUCT.md`를 따른다. Spring Security, 캐시, 메시징은 실제 요구가 승인되기 전 추가하지 않는다.

## Verification

Kotest `BehaviorSpec`의 given-when-then으로 동작을 검증한다. Controller는 `BaseControllerTest`, DB를 사용하는 Service는 `BaseServiceTest`를 상속해 동일한 Spring profile, Clock, DB 정리 방식을 사용한다. null 불가 조회는 `getXxx`, null 가능 조회는 `findXxx`로 이름 짓고, 메서드는 추상적인 동사 대신 실제 행위를 드러내는 짧은 이름을 사용한다. `./gradlew test`를 실행한다.
