# Database Adapter Ignore
<!-- updated: 2026-12-29 -->

Do not let an entity or a Spring Data type out through a port, and do not save a change by making the entity anew.

```kotlin
interface ProfileStore : JpaRepository<ProfileEntity, Long>

override fun save(profile: Profile): Profile =
    profileRepository.save(ProfileEntity(id = profile.id, name = profile.name)).toProfile()
```

Do not put a rule of the domain in the adapter: another adapter would not have it.
