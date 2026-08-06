# Example Domain Context

새 도메인은 다음 책임으로 시작한다.

```text
profile/
  api/                HTTP Request, Response, Api, Controller
  application/        ProfileService
  domain/             ProfileEntity, 상태와 규칙
  infrastructure/     JpaProfileRepository
```

```kotlin
class ProfileService(
    private val profileRepository: JpaProfileRepository,
) {
    fun get(id: Long): ProfileResponse =
        profileRepository.findById(id)
            .map { it.toResponse() }
            .orElseThrow { IllegalArgumentException("프로필을 찾을 수 없습니다.") }
}
```

```kotlin
class ProfileServiceTest : BehaviorSpec({
    given("존재하지 않는 프로필 ID가 주어지면") {
        `when`("조회할 때") {
            then("사용자에게 의미 있는 오류를 반환한다") {
                // 외부 동작을 검증한다.
            }
        }
    }
})
```
