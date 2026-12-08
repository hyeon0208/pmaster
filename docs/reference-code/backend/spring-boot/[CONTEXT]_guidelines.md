# Spring Boot Stack Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

- Baseline: Spring Boot 4.1, Kotlin 2.3, Java 25 (checked 2026-12-01, source https://docs.spring.io/spring-boot/system-requirements.html, https://docs.spring.io/spring-boot/reference/features/kotlin.html)

This folder is the reference for the Kotlin and Spring Boot backend. `scripts/verify` compares the versions declared in `backend/build.gradle.kts` (Spring Boot plugin and BOM, Kotlin plugin, Java toolchain) with the baseline above, down to major.minor. When you raise a version, check that the guides below still hold for it, then update the baseline line.

Sub-guides: `api`, `application` (`dto`), `domain`, `infrastructure`, `support`, `testing`, `example-domain`.

Comments say only why (an outside constraint, the reason for a bug workaround). Do not write comments that describe what the code does (review rule). A check blocks TODO and FIXME.
