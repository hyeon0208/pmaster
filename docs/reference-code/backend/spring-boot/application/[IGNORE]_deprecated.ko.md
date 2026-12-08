# Application Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

읽기와 쓰기를 하나의 범용 Service에 섞거나, 단순 위임을 위한 Service interface를 만들지 않는다.

```kotlin
interface ProfileService {
    fun process(request: Any): Any
}

@Service
class ProfileServiceImpl : ProfileService
```

`ProfileReadService`, `ProfileWriteService`로 책임을 나누고 `getProfile`, `createProfile`처럼 의도를 드러내는 메서드를 사용한다. 의미 없는 `Request -> Command -> Input -> Result -> Response` 변환도 만들지 않는다.
