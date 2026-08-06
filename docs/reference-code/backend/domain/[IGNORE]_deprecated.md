# Domain Ignore

JPA Entity를 `data class`로 만들거나 API 응답으로 노출하지 않는다.

```kotlin
data class ProfileEntity(val id: Long)
```

Entity와 Response DTO는 역할별로 분리한다.
