# Infrastructure Context
<!-- updated: 2026-12-08 -->

Spring Data JPA repositories live in infrastructure.

```kotlin
interface JpaProfileRepository : JpaRepository<ProfileEntity, Long>
```

Services inject them directly. Complex queries use the JPA approach currently chosen.
