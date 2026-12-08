# Application Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

Name a read service `XxxReadService` and do not put a class-level `@Transactional` on it. Put `@Transactional(readOnly = true)` only on methods that need a read transaction.

```kotlin
@Service
class ProfileReadService(
    private val profileRepository: JpaProfileRepository,
) {
    @Transactional(readOnly = true)
    fun getProfile(id: Long): ProfileResponse =
        profileRepository.findById(id)
            .map(ProfileResponse::from)
            .orElseThrow { IllegalArgumentException("Profile not found.") }

    fun findProfile(id: Long): ProfileResponse? =
        profileRepository.findById(id)
            .map(ProfileResponse::from)
            .orElse(null)
}
```

Name a write service `XxxWriteService` and put a class-level `@Transactional` on it. Do not make service interfaces.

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

Use `getXxx` for a lookup that cannot return null and `findXxx` for one that can. Entity or domain to DTO conversion lives in the DTO's companion factory in `application.dto`. Name methods for what they actually do, briefly, instead of abstract names such as `process`, `handle` or `execute`.
