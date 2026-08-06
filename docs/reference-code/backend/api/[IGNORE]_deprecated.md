# API Ignore

Controller가 Repository를 직접 호출하지 않는다.

```kotlin
fun getProfile(id: Long) = profileRepository.findById(id)
```

HTTP 객체와 비즈니스 규칙은 Service 경계에서 분리한다.
