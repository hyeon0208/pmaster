# API Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not mix Swagger annotations into the controller implementation, and do not put several DTOs in one generic container or nested class.

```kotlin
class ProfileDtos {
    data class CreateRequest(val name: String)
    data class UpdateRequest(val name: String)
    data class Response(val id: Long, val name: String)
}
```

Split them into top-level types and files by role, such as `CreateProfileRequest`, `UpdateProfileRequest` and `ProfileResponse`, in `application.dto`.
