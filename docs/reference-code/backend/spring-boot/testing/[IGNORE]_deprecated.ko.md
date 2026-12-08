# Testing Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

JUnit 스타일의 구현 세부사항 검증이나 테스트마다 서로 다른 Spring 초기화 방식을 만들지 않는다.

```kotlin
verify(exactly = 1) { repository.save(any()) }
```

Repository 호출 횟수보다 반환값, 예외, HTTP 상태와 데이터 상태를 검증한다. Controller와 Service 테스트는 공통 BaseTest를 우회하지 않는다.
