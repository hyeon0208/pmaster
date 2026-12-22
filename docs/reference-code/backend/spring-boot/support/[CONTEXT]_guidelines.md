# Support Context
<!-- updated: 2026-12-23 -->

`support` holds shared classes that do not depend on the service's domain and can be reused as they are in other projects. The template provides `BaseEntity`, `JpaAuditingConfiguration`, `TimeConfiguration` and `GlobalExceptionHandler`.

```kotlin
@MappedSuperclass
@EntityListeners(AuditingEntityListener::class)
abstract class BaseEntity {
    @CreatedDate
    lateinit var createdAt: LocalDateTime
        protected set

    @LastModifiedDate
    lateinit var updatedAt: LocalDateTime
        protected set
}
```

Exceptions become HTTP responses once, in the `@RestControllerAdvice` class `GlobalExceptionHandler`. Operational logs are structured and never record sensitive data.
