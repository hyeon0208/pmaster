# Application Context
<!-- updated: 2026-12-22 -->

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

Name a write service `XxxWriteService` and put a class-level `@Transactional` on it. Do not make service interfaces. Exception: a flow that calls an outside service (a payment, for example) does not hold a transaction during the call, so its service has no class-level `@Transactional`. A short transaction marks the target in progress, the call runs outside any transaction, and a second short transaction checks the conditions again and confirms. If they no longer hold, cancel the outside effect; if the result is unknown, leave it marked to be checked. Put each short transaction in another bean's method: a call to a method of the same class does not go through the proxy that starts the transaction.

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
