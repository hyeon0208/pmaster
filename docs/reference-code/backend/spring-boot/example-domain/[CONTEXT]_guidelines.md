# Example Domain Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

A new domain starts with this structure, one file per role.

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

Each file holds one main top-level type. Do not use `Models.kt`, `Dtos.kt`, nested DTO containers or an abstract `ProfileManager`.
