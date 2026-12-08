# DTO Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

DTOs live in each domain's `application.dto`. Name request DTOs `XxxRequest` and response DTOs `XxxResponse`, with one top-level DTO per file.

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
