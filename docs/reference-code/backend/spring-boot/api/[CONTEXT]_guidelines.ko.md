# API Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

`XxxApi`는 Swagger API 명세만 작성한다. `XxxController`는 `XxxApi`를 구현하고 Spring MVC annotation과 HTTP 경계만 담당한다.

```kotlin
@Tag(name = "Profile")
interface ProfileApi {
    @Operation(summary = "프로필 조회")
    @ApiResponse(responseCode = "200", description = "프로필 조회 성공")
    fun getProfile(id: Long): ProfileResponse
}

@RestController
@RequestMapping("/api/v1/profiles")
class ProfileController(
    private val profileReadService: ProfileReadService,
) : ProfileApi {
    @GetMapping("/{id}")
    override fun getProfile(@PathVariable id: Long): ProfileResponse =
        profileReadService.getProfile(id)
}
```

`ProfileApi`, `ProfileController`는 `api`에 두고, `CreateProfileRequest`, `ProfileResponse`는 `application.dto`에 둔다. 모두 독립 파일에 둔다. Controller는 Repository를 직접 호출하지 않는다.
