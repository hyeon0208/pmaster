# Example Domain Ignore

도메인 전체를 하나의 `ProfileManager` 또는 `Models.kt`에 모으지 않는다.

```kotlin
class ProfileManager {
    fun create() {}
    fun get() {}
    fun delete() {}
}
```

각 타입은 한 역할과 파일명에 맞춰 분리한다.
