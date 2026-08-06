# Application Context

Service가 유스케이스와 트랜잭션을 담당한다.

```kotlin
@Transactional
fun create(request: CreateProfileRequest): ProfileResponse {
    val profile = ProfileEntity(name = request.name)
    return profileRepository.save(profile).toResponse()
}
```

단순 Request와 Response를 별도 Command와 Result로 감싸지 않는다.
