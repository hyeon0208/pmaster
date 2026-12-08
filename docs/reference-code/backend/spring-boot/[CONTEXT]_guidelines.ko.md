# Spring Boot Stack Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

- 기준 버전: Spring Boot 4.1, Kotlin 2.3, Java 25 (확인 2026-12-01, 출처 https://docs.spring.io/spring-boot/system-requirements.html, https://docs.spring.io/spring-boot/reference/features/kotlin.html)

이 폴더는 Kotlin·Spring Boot 백엔드의 레퍼런스다. `scripts/verify`가 `backend/build.gradle.kts`의 선언 버전(Spring Boot plugin·BOM, Kotlin plugin, Java toolchain)을 위 기준 버전과 major.minor로 비교한다. 버전을 올리면 아래 가이드가 새 버전에서도 맞는지 확인하고 기준 버전 줄을 고친다.

하위 가이드: `api`, `application`(`dto`), `domain`, `infrastructure`, `support`, `testing`, `example-domain`.

주석은 왜 그렇게 했는지(외부 제약, 버그 회피 이유)만 쓴다. 무엇을 하는지 설명하는 주석은 쓰지 않는다(리뷰 규칙). TODO·FIXME는 검사가 막는다.
