# DTO Ignore
<!-- updated: 2026-12-08 -->

Do not put response conversion methods inside a service or inside an entity or domain object.

```kotlin
private fun ProfileEntity.toResponse(): ProfileResponse =
    ProfileResponse(id = id, name = name, isOwner = false)
```

```kotlin
fun toResponse(): ProfileResponse =
    ProfileResponse(id = id, name = name, isOwner = false)
```

Put the conversion in the DTO companion object, as in `ProfileResponse.from(profile)`. With two or more arguments use `ProfileResponse.of(...)`.
