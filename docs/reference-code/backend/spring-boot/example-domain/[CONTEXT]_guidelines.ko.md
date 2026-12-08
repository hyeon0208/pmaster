# Example Domain Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

새 도메인은 역할별 파일을 가진 다음 구조로 시작한다.

```text
profile/
  api/
    ProfileApi.kt
    ProfileController.kt
  application/
    ProfileReadService.kt
    ProfileWriteService.kt
    dto/
      CreateProfileRequest.kt
      ProfileResponse.kt
  domain/
    ProfileEntity.kt
  infrastructure/
    JpaProfileRepository.kt
```

한 파일에는 하나의 주요 top-level 타입만 둔다. `Models.kt`, `Dtos.kt`, 중첩 DTO container, 추상적인 `ProfileManager`는 사용하지 않는다.
