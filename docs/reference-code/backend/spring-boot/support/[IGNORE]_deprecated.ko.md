# Support Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

특정 도메인 이름이나 업무 정책을 `support`에 넣지 않는다.

```kotlin
class ProfileSupportService {
    fun createProfile() {}
}
```

Service와 ExceptionHandler에서 같은 예외를 중복 ERROR 로그로 남기거나, 각 Entity에 `createdAt`, `updatedAt`을 반복 선언하지 않는다.
