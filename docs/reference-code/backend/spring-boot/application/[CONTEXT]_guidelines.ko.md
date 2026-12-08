# Application Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

읽기 Service는 `XxxReadService`로 이름 짓고 class-level `@Transactional`을 붙이지 않는다. 읽기 트랜잭션이 필요한 메서드에만 `@Transactional(readOnly = true)`를 붙인다.

```kotlin
@Service
class ProfileReadService(
    private val profileRepository: JpaProfileRepository,
) {
    @Transactional(readOnly = true)
    fun getProfile(id: Long): ProfileResponse =
        profileRepository.findById(id)
            .map(ProfileResponse::from)
            .orElseThrow { IllegalArgumentException("프로필을 찾을 수 없습니다.") }

    fun findProfile(id: Long): ProfileResponse? =
        profileRepository.findById(id)
            .map(ProfileResponse::from)
            .orElse(null)
}
```

쓰기 Service는 `XxxWriteService`로 이름 짓고 class-level `@Transactional`을 붙인다. Service interface는 만들지 않는다.

```kotlin
@Service
@Transactional
class ProfileWriteService(
    private val profileRepository: JpaProfileRepository,
) {
    fun createProfile(request: CreateProfileRequest): ProfileResponse =
        ProfileResponse.from(profileRepository.save(ProfileEntity(name = request.name)))
}
```

null 불가 조회는 `getXxx`, null 가능 조회는 `findXxx`를 사용한다. Entity/Domain → DTO 변환은 `application.dto`의 DTO companion factory에 둔다. 메서드는 `process`, `handle`, `execute`처럼 추상적인 이름 대신 실제 행위를 드러내는 짧은 이름을 사용한다.
