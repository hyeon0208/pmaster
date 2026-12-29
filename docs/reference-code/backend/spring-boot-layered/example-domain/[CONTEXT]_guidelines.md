# Example Domain Context
<!-- updated: 2026-12-29 -->

A new feature adds its files to the folder of each role, one file per role. No folder is named after the feature: the file names say which feature they belong to.

```text
controller/
  ProfileApi.kt
  ProfileController.kt
service/
  ProfileReadService.kt
  ProfileWriteService.kt
repository/
  JpaProfileRepository.kt
domain/
  ProfileEntity.kt
dto/
  CreateProfileRequest.kt
  ProfileResponse.kt
```

Each file holds one main top-level type. Do not use `Models.kt`, `Dtos.kt`, nested DTO containers or an abstract `ProfileManager`.
