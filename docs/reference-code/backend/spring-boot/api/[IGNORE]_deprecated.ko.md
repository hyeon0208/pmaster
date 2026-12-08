# API Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

Swagger annotation을 Controller 구현체에 섞지 않고, 여러 DTO를 하나의 범용 container 또는 중첩 class로 만들지 않는다.

```kotlin
class ProfileDtos {
    data class CreateRequest(val name: String)
    data class UpdateRequest(val name: String)
    data class Response(val id: Long, val name: String)
}
```

`CreateProfileRequest`, `UpdateProfileRequest`, `ProfileResponse`처럼 역할별 top-level 타입과 파일로 분리하고 `application.dto`에 둔다.
