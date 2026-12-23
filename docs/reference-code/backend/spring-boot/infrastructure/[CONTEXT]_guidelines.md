# Infrastructure Context
<!-- updated: 2026-12-23 -->

Spring Data JPA repositories live in `infrastructure`, with no wrapper or adapter around them.

```kotlin
interface JpaProfileRepository : JpaRepository<ProfileEntity, Long>
```

Services inject them directly. Complex queries use the JPA approach currently chosen.
