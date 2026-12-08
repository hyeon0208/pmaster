# Infrastructure Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

Spring Data JPA repositories live in infrastructure.

```kotlin
interface JpaProfileRepository : JpaRepository<ProfileEntity, Long>
```

Services inject them directly. Complex queries use the JPA approach currently chosen.
