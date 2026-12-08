# Support Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not put a specific domain name or business policy in `support`.

```kotlin
class ProfileSupportService {
    fun createProfile() {}
}
```

Do not log the same exception as ERROR in both the service and the exception handler, and do not declare `createdAt` and `updatedAt` again in each entity.
