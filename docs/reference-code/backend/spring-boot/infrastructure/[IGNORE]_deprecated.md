# Infrastructure Ignore
<!-- updated: 2026-12-08 -->

Do not make a repository interface and implementation that only delegate.

```text
ProfileRepository -> ProfileRepositoryImpl -> JpaProfileRepository
```

Add a separate adapter only when a technology boundary is really needed.
