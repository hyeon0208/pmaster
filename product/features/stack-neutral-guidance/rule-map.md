# 규칙 대조표

옛 `backend/AGENTS.md`(2026-12-22, 6,201바이트)의 규칙이 지금 어디에 있는지 적는다. "문장"은 옮긴 문서에 있는 문장 전체이고, 테스트 `sng-moved`가 줄마다 확인한다. 문장을 고치면 이 표도 함께 고친다. 2026-12-23에 옛 글의 문장마다 새 문서와 견줬다: 글자까지 같지 않은 문장은 21개이고, 하나를 빼고 같은 뜻의 글이 새 문서에 있다. 뺀 하나는 "두 바탕 테스트 클래스가 프로필, Clock, DB 정리를 함께 쓴다"이다. `BaseControllerTest`에는 고정 Clock도 DB 정리도 없어 사실이 아니고, 맞는 문장이 `testing` 문서에 이미 있다.

읽는 시점: "늘"은 `backend/`에서 일할 때마다(폴더의 `AGENTS.md`), "백엔드 작업"은 `be-feat` 1단계에서 그 스택의 `[CONTEXT]_guidelines.md`를 모두 읽을 때다. Spring 문서의 폴더는 `docs/reference-code/backend/spring-boot/`이다.

| 옛 절 | 규칙 | 지금 문서 | 문장 | 읽는 시점 |
|---|---|---|---|---|
| (머리말) | 전문가 가이드 읽기 | `backend/AGENTS.md` | Before you start, read `docs/experts/backend.md` and, if it is there, `product/experts/backend.md` (paths from the project root), and work from that viewpoint. | 늘 |
| Scope | 기본 기술 | `[CONTEXT]_guidelines.md` | The API uses Spring MVC, JPA, PostgreSQL, Flyway, Bean Validation, OpenAPI, Kotest and MockK by default. | 백엔드 작업 |
| Required Reading | 정책, 계획, 작업, 참고 문서 | `backend/AGENTS.md` | Before a change, read `../product/PRODUCT.md`, `../PLAN.md`, the task (`scripts/pmx-task show <task>`) and every `../docs/reference-code/backend/<stack>/**/[CONTEXT]_guidelines.md`. | 늘 |
| Architecture | 도메인마다 네 패키지 | `[CONTEXT]_guidelines.md` | Under each domain's top-level package, keep `api`, `application`, `domain` and `infrastructure`. | 백엔드 작업 |
| Architecture | `support`는 기술 공용 코드만 | `[CONTEXT]_guidelines.md` | `support` holds only technical shared code that other services could use as is. | 백엔드 작업 |
| Architecture | 서비스가 유스케이스와 트랜잭션을 가짐 | `application/[CONTEXT]_guidelines.md` | Services own use cases and transactions. | 백엔드 작업 |
| Architecture | 저장소를 감싸지 않음 | `infrastructure/[CONTEXT]_guidelines.md` | Spring Data JPA repositories live in `infrastructure`, with no wrapper or adapter around them. | 백엔드 작업 |
| Architecture | `XxxApi`와 `XxxController`의 역할 | `api/[CONTEXT]_guidelines.md` | `XxxApi` holds only the Swagger API description. | 백엔드 작업 |
| Architecture | `XxxController`의 역할 | `api/[CONTEXT]_guidelines.md` | `XxxController` implements `XxxApi` and handles only Spring MVC annotations and the HTTP boundary. | 백엔드 작업 |
| Architecture | DTO의 자리 | `application/dto/[CONTEXT]_guidelines.md` | DTOs live in each domain's `application.dto`. | 백엔드 작업 |
| Architecture | DTO의 자리와 이름 | `application/dto/[CONTEXT]_guidelines.md` | Name request DTOs `XxxRequest` and response DTOs `XxxResponse`, with one top-level DTO per file. | 백엔드 작업 |
| Architecture | 컨트롤러와 서비스 사이의 DTO | `application/dto/[CONTEXT]_guidelines.md` | The controller passes the request DTO to the service, and the service returns the response DTO. | 백엔드 작업 |
| Architecture | 엔티티를 API DTO로 쓰지 않음 | `application/dto/[CONTEXT]_guidelines.md` | Do not expose entities as API DTOs, and do not add Command/Query/Result conversion layers that are not needed. | 백엔드 작업 |
| Architecture | 저장하는 객체를 API로 내보내지 않음(스택과 상관없는 말) | `backend/AGENTS.md` | Never return a stored object as the API response. | 늘 |
| Architecture | 필요 없는 변환 층을 만들지 않음 | `application/dto/[CONTEXT]_guidelines.md` | Do not expose entities as API DTOs, and do not add Command/Query/Result conversion layers that are not needed. | 백엔드 작업 |
| Architecture | 제네릭 DTO 안에 넣지 않고 한 파일에 모으지 않음 | `application/dto/[CONTEXT]_guidelines.md` | Do not nest requests and responses inside a generic DTO, or gather types with different responsibilities in `Models.kt` or `Dtos.kt`. | 백엔드 작업 |
| Architecture | 변환은 응답 DTO의 `companion object`에 | `application/dto/[CONTEXT]_guidelines.md` | The conversion from an entity or domain object to a response lives in the response DTO's `companion object`. | 백엔드 작업 |
| Architecture | 변환은 `from`과 `of` | `application/dto/[CONTEXT]_guidelines.md` | Use `from` for one argument and `of` for two or more. | 백엔드 작업 |
| Architecture | 서비스에 변환 함수를 쓰지 않음 | `application/dto/[CONTEXT]_guidelines.md` | A service calls `ProfileResponse.from(profile)` or `ProfileResponse.of(profile, isOwner)` to compose the use case; it does not define conversion functions itself. | 백엔드 작업 |
| Architecture | 엔티티가 규칙과 상태를 함께 가지고 `BaseEntity`를 상속 | `domain/[CONTEXT]_guidelines.md` | An entity extends `BaseEntity`, which manages `createdAt` and `updatedAt` with JPA auditing, and keeps its state and domain behavior together. | 백엔드 작업 |
| Architecture | 엔티티를 나누려면 승인 | `domain/[CONTEXT]_guidelines.md` | Propose separating the entity from a domain model, with the options and reasons, and get approval, only in a large service where the persistence model and the rules really grow complex independently. | 백엔드 작업 |
| Architecture | 읽기 서비스 | `application/[CONTEXT]_guidelines.md` | Name a read service `XxxReadService` and do not put a class-level `@Transactional` on it. | 백엔드 작업 |
| Architecture | 읽기 트랜잭션은 필요한 메서드에만 | `application/[CONTEXT]_guidelines.md` | Put `@Transactional(readOnly = true)` only on methods that need a read transaction. | 백엔드 작업 |
| Architecture | 쓰기 서비스, 인터페이스 없음 | `application/[CONTEXT]_guidelines.md` | Name a write service `XxxWriteService` and put a class-level `@Transactional` on it. Do not make service interfaces. | 백엔드 작업 |
| Architecture | 외부 호출이 있는 흐름의 예외 | `application/[CONTEXT]_guidelines.md` | Exception: a flow that calls an outside service (a payment, for example) does not hold a transaction during the call, so its service has no class-level `@Transactional`. | 백엔드 작업 |
| Architecture | 외부 호출의 짧은 트랜잭션 둘 | `application/[CONTEXT]_guidelines.md` | A short transaction marks the target in progress, the call runs outside any transaction, and a second short transaction checks the conditions again and confirms. | 백엔드 작업 |
| Architecture | 외부 호출 뒤 조건이 어긋나거나 결과를 모를 때 | `application/[CONTEXT]_guidelines.md` | If they no longer hold, cancel the outside effect; if the result is unknown, leave it marked to be checked. | 백엔드 작업 |
| Architecture | 짧은 트랜잭션은 다른 빈에 | `application/[CONTEXT]_guidelines.md` | Put each short transaction in another bean's method: a call to a method of the same class does not go through the proxy that starts the transaction. | 백엔드 작업 |
| Architecture | 외부 호출 중에 트랜잭션을 잡지 않음(스택과 상관없는 말) | `backend/AGENTS.md` | Do not hold a transaction open while an outside service is called (a payment, for example): mark the target in progress, call, then check the conditions again and confirm. | 늘 |
| Architecture | 외부 호출 뒤 조건이 어긋나거나 결과를 모를 때(스택과 상관없는 말) | `backend/AGENTS.md` | If they no longer hold, cancel the outside effect; leave an unknown result marked to be checked. | 늘 |
| Enforced Rules | `Clock` 주입 | `[CONTEXT]_guidelines.md` | Get the current time from the injected `Clock` (no direct `now()` or `currentTimeMillis()` calls) | 백엔드 작업 |
| Enforced Rules | 파일마다 공개 타입 하나 | `[CONTEXT]_guidelines.md` | One public top-level type per file (sealed subtypes in the same file are the exception) | 백엔드 작업 |
| Enforced Rules | 컨트롤러가 저장소에 기대지 않음 | `[CONTEXT]_guidelines.md` | Controllers do not depend on repositories | 백엔드 작업 |
| Enforced Rules | TODO와 FIXME 없음 | `[CONTEXT]_guidelines.md` | No TODO or FIXME comments in `src/main` | 백엔드 작업 |
| Enforced Rules | API가 바뀌면 `openapi.json`도 | `[CONTEXT]_guidelines.md` | When the API changes, update `openapi.json` with it | 백엔드 작업 |
| Enforced Rules | 강제한 규칙의 문장은 표로 옮김 | `[CONTEXT]_guidelines.md` | Add new rules the same way, and move the sentence of an enforced rule into this table. | 백엔드 작업 |
| Enforced Rules | 규칙마다 위반 예시 테스트, 새 규칙도 같은 방법 | `[CONTEXT]_guidelines.md` | Each rule has a test that fails on a violation fixture (`src/test/fixtures/architecture/`). | 백엔드 작업 |
| Operations | 오류를 한 곳에서 바꿈 | `support/[CONTEXT]_guidelines.md` | Exceptions become HTTP responses once, in the `@RestControllerAdvice` class `GlobalExceptionHandler`. | 백엔드 작업 |
| Operations | 오류를 한 곳에서 바꿈(스택과 상관없는 말) | `backend/AGENTS.md` | Convert every API exception to a response the same way, in one place. | 늘 |
| Operations | 구조화 로그, 민감한 값 없음 | `backend/AGENTS.md` | Write operational logs as structured logs, without sensitive data or PII. | 늘 |
| Operations | 경계에서만 검증 | `backend/AGENTS.md` | Validate only at input and external boundaries. | 늘 |
| Operations | JVM 버전 확인과 함께 바꿀 곳 | `[CONTEXT]_guidelines.md` | Confirm the JVM version with the person before implementing and record it in `PLAN.md`. | 백엔드 작업 |
| Operations | JVM 버전을 함께 바꿀 곳 | `[CONTEXT]_guidelines.md` | Update `jvmVersion` in `build.gradle.kts`, the Docker build and runtime images, and the GitHub Actions Java version together. | 백엔드 작업 |
| Operations | Gradle, Kotlin, Spring Boot 호환 확인 | `[CONTEXT]_guidelines.md` | Check Gradle, Kotlin and Spring Boot compatibility against Context7 or the official docs. | 백엔드 작업 |
| Configuration | 프로필 이름 확인, `test` 유지, 안 쓰는 예시 제거 | `[CONTEXT]_guidelines.md` | Confirm the production profile names and the default active profile with the person during initialization. | 백엔드 작업 |
| Configuration | `test`는 늘 두고 고르지 않은 예시는 지움 | `[CONTEXT]_guidelines.md` | Always keep the `test` profile, and remove the template's example profiles that were not chosen. | 백엔드 작업 |
| Configuration | 프로필마다 다른 값의 자리 | `[CONTEXT]_guidelines.md` | `application.yml` holds only settings shared by every profile; per-environment differences go in `application-<profile>.yml`. | 백엔드 작업 |
| Configuration | 틀의 기본 예시 프로필 | `[CONTEXT]_guidelines.md` | The template's default examples are `local`, `dev`, `prod` and `test` in the test resources. | 백엔드 작업 |
| Configuration | 공용 설정과 프로필별 설정 | `[CONTEXT]_guidelines.md` | `application.yml` holds only settings shared by every profile; per-environment differences go in `application-<profile>.yml`. | 백엔드 작업 |
| Configuration | 환경 변수는 비밀값과 배포마다 다른 값만 | `[CONTEXT]_guidelines.md` | Reference environment variables only for secrets and for values that change per deployment and must be adjustable without a redeploy. | 백엔드 작업 |
| Configuration | 어디서나 같은 값은 YAML에 | `[CONTEXT]_guidelines.md` | Fixed values that are the same everywhere stay in YAML. | 백엔드 작업 |
| Configuration | 안전한 기본 DB 값은 로컬만 | `[CONTEXT]_guidelines.md` | Only the local environment may have safe default DB values; external connection values for `dev` and `prod` must fail when missing. | 백엔드 작업 |
| Configuration | 배포 환경의 연결 값은 없으면 실패(스택과 상관없는 말) | `backend/AGENTS.md` | Only the local environment may have default connection values; every deployed one fails when a value is missing. | 늘 |
| Configuration | `dev`와 `prod`의 연결 값은 없으면 실패 | `[CONTEXT]_guidelines.md` | Only the local environment may have safe default DB values; external connection values for `dev` and `prod` must fail when missing. | 백엔드 작업 |
| Configuration | `.env.example`에 적고 `.env`는 넣지 않음 | `backend/AGENTS.md` | Record externally injected values in the root `.env.example`, and never add the real root `.env` to Git. | 늘 |
| Configuration | SQL 로그는 테스트 환경만(스택과 상관없는 말) | `backend/AGENTS.md` | Only the test environment logs SQL or its values. | 늘 |
| Configuration | SQL 로그는 `test`만, 켜는 값 셋 | `[CONTEXT]_guidelines.md` | Only the `test` profile turns on SQL debugging: `org.hibernate.SQL` at `DEBUG`, `org.hibernate.orm.jdbc.bind` at `TRACE`, and `hibernate.format_sql` enabled. | 백엔드 작업 |
| Configuration | SQL 로그를 다른 프로필에 넣지 않음 | `[CONTEXT]_guidelines.md` | Do not add these log settings to `local`, `dev` or `prod`. | 백엔드 작업 |
| Service-specific Extensions | 서비스마다 다른 값은 계획과 정책을 따름 | `backend/AGENTS.md` | API prefix, authentication, per-domain concurrency, data retention and provider-specific runtime values follow `../PLAN.md` and `../product/PRODUCT.md`. | 늘 |
| Service-specific Extensions | 승인 전에 더하지 않을 것(스택과 상관없는 말) | `backend/AGENTS.md` | Do not add authentication, caching or messaging before a real need is approved. | 늘 |
| Service-specific Extensions | 승인 전에 더하지 않을 것 | `[CONTEXT]_guidelines.md` | Do not add Spring Security, caching or messaging before a real need is approved. | 백엔드 작업 |
| Data and Tests | 열과 JSON | `backend/AGENTS.md` | Storage follows the data's queries, integrity rules and update boundaries: fields queried, constrained or updated on their own get columns or tables; JSON only for a document read and written whole. | 늘 |
| Data and Tests | 동작마다 테스트 | `backend/AGENTS.md` | Every behavior has a test, and every test would catch a real regression. | 늘 |
| Verification | given-when-then과 `BehaviorSpec` | `testing/[CONTEXT]_guidelines.md` | Write tests as given-when-then with Kotest `BehaviorSpec`. | 백엔드 작업 |
| Verification | 어느 테스트가 어느 바탕 클래스를 상속하나 | `testing/[CONTEXT]_guidelines.md` | Controller tests extend `BaseControllerTest`; service tests that use the database extend `BaseServiceTest`. | 백엔드 작업 |
| Verification | 공용 테스트 바탕 클래스 | `testing/[CONTEXT]_guidelines.md` | `BaseServiceTest` provides the test profile, a fixed Clock and H2 database cleanup. | 백엔드 작업 |
| Verification | `getXxx`와 `findXxx`, 짧은 이름 | `application/[CONTEXT]_guidelines.md` | Use `getXxx` for a lookup that cannot return null and `findXxx` for one that can. | 백엔드 작업 |
| Verification | 하는 일을 말하는 짧은 이름 | `application/[CONTEXT]_guidelines.md` | Name methods for what they actually do, briefly, instead of abstract names such as `process`, `handle` or `execute`. | 백엔드 작업 |
| Verification | 전체 테스트 명령 | `[CONTEXT]_guidelines.md` | `./gradlew test --no-daemon` | 백엔드 작업 |
| Verification | 전체 검사를 돌림(스택과 상관없는 말) | `backend/AGENTS.md` | Run the full check in the `Commands` section of the stack's first guide (`../docs/reference-code/backend/<stack>/[CONTEXT]_guidelines.md`), or the `checks` of `../workflow.config.json` when they are set. | 늘 |

## 스킬에서 스택 문서로 옮긴 것

`be-feat`와 `fe-feat`에서 도구 이름과 함께 빠진 문장이다.

| 옛 자리 | 규칙 | 지금 문서 | 문장 | 읽는 시점 |
|---|---|---|---|---|
| be-feat 3단계 | 테스트 하나는 전체 이름으로 | `[CONTEXT]_guidelines.md` | `./gradlew test --tests <fully qualified class name>` (no wildcards, see `testing`) | 백엔드 작업 |
| be-feat 4단계 | API 계약 다시 만들기 | `[CONTEXT]_guidelines.md` | `./gradlew test -PupdateOpenApi --no-daemon` | 백엔드 작업 |
| be-feat 5단계 | 전체 검사 | `[CONTEXT]_guidelines.md` | `./gradlew test --no-daemon` | 백엔드 작업 |
| be-feat 5단계 | 검사 테스트를 고쳐서 통과하지 않음 | `[CONTEXT]_guidelines.md` | These tests are protected: fix the code, do not edit them to pass. | 백엔드 작업 |
| fe-feat 3단계 | API 타입 다시 만들기 (React) | `docs/reference-code/frontend/react-vite/[CONTEXT]_guidelines.md` | `npm run api:types` | 화면 작업 |
| fe-feat 4단계 | 설치된 도구만 씀 (React) | `docs/reference-code/frontend/react-vite/[CONTEXT]_guidelines.md` | `npm run test -- <path>` or `npx --no-install vitest run <path>` | 화면 작업 |
| fe-feat 5단계 | 전체 검사 (React) | `docs/reference-code/frontend/react-vite/[CONTEXT]_guidelines.md` | `npm run check` | 화면 작업 |
| fe-feat 3단계 | API 타입 다시 만들기 (Next.js) | `docs/reference-code/frontend/nextjs/[CONTEXT]_guidelines.md` | `npm run api:types` | 화면 작업 |
| fe-feat 4단계 | 설치된 도구만 씀 (Next.js) | `docs/reference-code/frontend/nextjs/[CONTEXT]_guidelines.md` | `npm run test -- <path>` or `npx --no-install vitest run <path>` | 화면 작업 |
| fe-feat 5단계 | 전체 검사 (Next.js) | `docs/reference-code/frontend/nextjs/[CONTEXT]_guidelines.md` | `npm run check` | 화면 작업 |
