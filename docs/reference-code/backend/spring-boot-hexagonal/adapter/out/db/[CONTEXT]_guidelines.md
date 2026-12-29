# Database Adapter Context
<!-- updated: 2026-12-29 -->

The JPA entity, the Spring Data repository and the class that implements the port live in `adapter.out.db`. Only this folder knows the tables. An entity extends `BaseEntity`, which manages `createdAt` and `updatedAt` with JPA auditing, and holds no domain rules.

```kotlin
@Entity
class ProfileEntity(
    @Column(nullable = false)
    var name: String,
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long = 0,
) : BaseEntity() {
    fun toProfile(): Profile =
        Profile(id = id, name = name)
}
```

```kotlin
interface JpaProfileRepository : JpaRepository<ProfileEntity, Long>
```

```kotlin
@Component
class DbProfileStore(
    private val profileRepository: JpaProfileRepository,
) : ProfileStore {
    override fun find(id: Long): Profile? =
        profileRepository.findByIdOrNull(id)?.toProfile()

    override fun save(profile: Profile): Profile {
        if (profile.id == 0L) return profileRepository.save(ProfileEntity(name = profile.name)).toProfile()
        val entity = profileRepository.findByIdOrNull(profile.id) ?: throw IllegalStateException("The profile to change is gone.")
        entity.name = profile.name
        return profileRepository.save(entity).toProfile()
    }
}
```

To change what is stored, read its entity and copy the values that may change. A new entity with the same id would lose `createdAt` and every column the domain does not know. When the row is gone, fail instead of making it again.

Point to a row of another feature by its id (`val memberId: Long`), not by its entity, and get its data from that feature's service: its entities and repositories are closed to other features.

Complex queries use the JPA approach currently chosen, behind the same port.
