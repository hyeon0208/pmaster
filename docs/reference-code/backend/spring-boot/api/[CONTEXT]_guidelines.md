# API Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

`XxxApi` holds only the Swagger API description. `XxxController` implements `XxxApi` and handles only Spring MVC annotations and the HTTP boundary.

```kotlin
@Tag(name = "Profile")
interface ProfileApi {
    @Operation(summary = "Get a profile")
    @ApiResponse(responseCode = "200", description = "Profile found")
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

`ProfileApi` and `ProfileController` go in `api`; `CreateProfileRequest` and `ProfileResponse` go in `application.dto`. Each is in its own file. A controller does not call a repository directly.
