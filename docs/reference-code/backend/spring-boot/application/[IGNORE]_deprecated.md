# Application Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not mix reads and writes in one generic service, and do not make a service interface that only delegates.

```kotlin
interface ProfileService {
    fun process(request: Any): Any
}

@Service
class ProfileServiceImpl : ProfileService
```

Split the responsibility into `ProfileReadService` and `ProfileWriteService`, with methods that show the intent, such as `getProfile` and `createProfile`. Do not add meaningless `Request -> Command -> Input -> Result -> Response` conversions either.
