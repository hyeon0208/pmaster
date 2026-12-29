# Domain Context
<!-- updated: 2026-12-29 -->

A domain class is plain Kotlin. It keeps its state and its rules together and knows nothing of JPA, Spring or HTTP; how it is stored is the business of the database adapter.

```kotlin
class Profile(
    val id: Long = 0,
    name: String,
) {
    var name: String = name
        private set

    fun rename(newName: String) {
        require(newName.isNotBlank()) { "Name must not be blank." }
        name = newName
    }
}
```

An `id` of 0 means it was not saved yet. A domain class may use the Kotlin standard library, `java.time`, `java.util`, `java.math`, other domain classes, and `BusinessException` with `ErrorCode`.
