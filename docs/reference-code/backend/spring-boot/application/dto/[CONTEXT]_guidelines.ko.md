# DTO Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

DTO는 각 도메인의 `application.dto`에 둔다. 요청 DTO는 `XxxRequest`, 응답 DTO는 `XxxResponse`로 이름 짓고, 한 파일에 하나의 top-level DTO만 둔다.

Entity 또는 Domain을 Response로 변환하는 로직은 Response DTO의 `companion object`에 둔다. 인자가 하나면 `from`, 둘 이상이면 `of`를 사용한다.

```kotlin
data class ProfileSaveResponse(
    val id: Long,
    val name: String,
    val isOwner: Boolean,
) {
    companion object {
        fun from(profile: ProfileEntity): ProfileResponse =
            ProfileResponse(
                id = profile.id,
                name = profile.name,
                isOwner = false,
            )

        fun of(profile: ProfileEntity, isOwner: Boolean): ProfileResponse =
            ProfileResponse(
                id = profile.id,
                name = profile.name,
                isOwner = isOwner,
            )
    }
}
```

Service는 `ProfileResponse.from(profile)` 또는 `ProfileResponse.of(profile, isOwner)`를 호출해 유스케이스를 조합할 뿐, 변환 함수를 직접 정의하지 않는다.
