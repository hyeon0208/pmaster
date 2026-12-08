# Domain Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

JPA Entity를 `data class`로 만들거나, 같은 역할의 Entity와 Domain 클래스를 근거 없이 중복하지 않는다.

```kotlin
data class ProfileEntity(val id: Long)

class ProfileDomain(val id: Long)
```

Entity는 API 응답으로 노출하지 않는다. 규모와 복잡도 근거 없이 Entity와 Domain을 분리하는 구조도 만들지 않는다.
