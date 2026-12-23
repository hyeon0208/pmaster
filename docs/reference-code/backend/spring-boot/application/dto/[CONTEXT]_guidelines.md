# DTO Context
<!-- updated: 2026-12-23 -->

DTOs live in each domain's `application.dto`. Name request DTOs `XxxRequest` and response DTOs `XxxResponse`, with one top-level DTO per file. The controller passes the request DTO to the service, and the service returns the response DTO. Do not expose entities as API DTOs, and do not add Command/Query/Result conversion layers that are not needed.

Do not nest requests and responses inside a generic DTO, or gather types with different responsibilities in `Models.kt` or `Dtos.kt`.

The conversion from an entity or domain object to a response lives in the response DTO's `companion object`. Use `from` for one argument and `of` for two or more.

```kotlin
data class ProfileSaveResponse(
    val id: Long,
    val name: String,
    val isOwner: Boolean,
) {
    companion object {
        fun from(profile: ProfileEntity): ProfileResponse =
            ProfileResponse(
                id = profile.id,
                name = profile.name,
                isOwner = false,
            )

        fun of(profile: ProfileEntity, isOwner: Boolean): ProfileResponse =
            ProfileResponse(
                id = profile.id,
                name = profile.name,
                isOwner = isOwner,
            )
    }
}
```

A service calls `ProfileResponse.from(profile)` or `ProfileResponse.of(profile, isOwner)` to compose the use case; it does not define conversion functions itself.
