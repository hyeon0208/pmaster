# Domain Ignore
<!-- updated: 2026-12-29 -->

Do not put database or web annotations on a domain class, and do not make it a bag of values whose rules live in a service.

```kotlin
@Entity
class Profile(
    @Id val id: Long,
    var name: String,
)
```

Do not return a domain object as an API response.
