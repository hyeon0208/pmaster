# DTO Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

Service 내부 또는 Entity/Domain 내부에 Response 변환 메서드를 두지 않는다.

```kotlin
private fun ProfileEntity.toResponse(): ProfileResponse =
    ProfileResponse(id = id, name = name, isOwner = false)
```

```kotlin
fun toResponse(): ProfileResponse =
    ProfileResponse(id = id, name = name, isOwner = false)
```

변환은 `ProfileResponse.from(profile)`처럼 DTO companion object에 둔다. 인자가 둘 이상이면 `ProfileResponse.of(...)`를 사용한다.
