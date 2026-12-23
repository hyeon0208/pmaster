# Domain Ignore
<!-- updated: 2026-12-08 -->

Do not make a JPA entity a `data class`, and do not duplicate an entity and a domain class with the same role without a reason.

```kotlin
data class ProfileEntity(val id: Long)

class ProfileDomain(val id: Long)
```

Do not expose an entity as an API response. Do not split entity and domain without a size or complexity reason.
