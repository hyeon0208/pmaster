# Infrastructure Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

Spring Data JPA Repository는 infrastructure에 둔다.

```kotlin
interface JpaProfileRepository : JpaRepository<ProfileEntity, Long>
```

Service가 이를 직접 주입받고, 복잡한 조회는 현재 선택된 JPA 방식으로 구현한다.
