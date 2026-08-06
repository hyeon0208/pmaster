# API Context

API 명세와 HTTP 구현을 분리한다.

```kotlin
interface ProfileApi {
    fun getProfile(id: Long): ProfileResponse
}

@RestController
class ProfileController(
    private val profileService: ProfileService,
) : ProfileApi {
    override fun getProfile(id: Long) = profileService.getProfile(id)
}
```

Controller는 Request를 Service에 전달하고 Response를 반환한다.
