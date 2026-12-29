# Repository Context
<!-- updated: 2026-12-29 -->

Spring Data JPA repositories live in `repository`, with no wrapper or adapter around them.

```kotlin
interface JpaProfileRepository : JpaRepository<ProfileEntity, Long>
```

Services inject them directly. Complex queries use the JPA approach currently chosen.
