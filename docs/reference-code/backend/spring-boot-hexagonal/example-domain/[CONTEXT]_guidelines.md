# Example Domain Context
<!-- updated: 2026-12-29 -->

A new domain starts with this structure, one file per role. `domain` and `application` are the core; `adapter` holds its links to the outside.

```text
profile/
  domain/
    Profile.kt
  application/
    ProfileReadService.kt
    ProfileWriteService.kt
    port/
      ProfileStore.kt
  adapter/
    in/
      web/
        ProfileApi.kt
        ProfileController.kt
        dto/
          CreateProfileRequest.kt
          ProfileResponse.kt
    out/
      db/
        DbProfileStore.kt
        JpaProfileRepository.kt
        ProfileEntity.kt
```

A request goes from `ProfileController` to `ProfileWriteService` to `ProfileStore`, which is a `DbProfileStore` in the running service. Every other link gets its own folder: a payment company `adapter/out/payment/`, a scheduled job `adapter/in/schedule/`.

Each file holds one main top-level type. Do not use `Models.kt`, `Dtos.kt`, nested DTO containers or an abstract `ProfileManager`.
