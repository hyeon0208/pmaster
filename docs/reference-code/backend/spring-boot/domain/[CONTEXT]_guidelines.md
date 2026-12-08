# Domain Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

By default the JPA entity is also the domain class. An entity extends `BaseEntity`, which manages `createdAt` and `updatedAt` with JPA auditing, and keeps its state and domain behavior together.

```kotlin
@Entity
class ProfileEntity(
    @Column(nullable = false)
    private var name: String,
) : BaseEntity() {
    fun rename(newName: String) {
        require(newName.isNotBlank()) { "Name must not be blank." }
        name = newName
    }
}
```

Propose separating the entity from a domain model, and get approval, only in a large service where the persistence model and the rules really grow complex independently.
