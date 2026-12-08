# Example Domain Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

서로 다른 변경 이유를 하나의 파일이나 클래스에 모으지 않는다.

```kotlin
class ProfileManager {
    fun handle() {}
    fun process() {}
    fun execute() {}
}
```

Controller, ReadService, WriteService, Entity, Repository, Request, Response는 각각의 역할과 파일명으로 분리한다.
