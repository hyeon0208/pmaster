# Example Domain Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not gather different reasons to change into one file or class.

```kotlin
class ProfileManager {
    fun handle() {}
    fun process() {}
    fun execute() {}
}
```

Split the controller, read service, write service, entity, repository, request and response into their own roles and file names.
