# Application Context
<!-- updated: 2026-12-22 -->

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

쓰기 Service는 `XxxWriteService`로 이름 짓고 class-level `@Transactional`을 붙인다. Service interface는 만들지 않는다. 예외: 외부 서비스(결제 등)를 호출하는 흐름은 호출하는 동안 트랜잭션을 잡지 않으므로 그 Service에는 class-level `@Transactional`을 붙이지 않는다. 짧은 트랜잭션으로 대상을 처리 중으로 바꾸고, 트랜잭션 밖에서 호출한 뒤, 두 번째 짧은 트랜잭션에서 조건을 다시 확인하고 확정한다. 조건이 어긋나면 외부 작업을 취소하고, 결과를 모르면 확인할 것으로 남긴다. 짧은 트랜잭션은 각각 다른 빈의 메서드에 둔다. 같은 클래스의 메서드를 부르면 트랜잭션을 시작하는 프록시를 거치지 않는다.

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
