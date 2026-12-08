# Infrastructure Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not make a repository interface and implementation that only delegate.

```text
ProfileRepository -> ProfileRepositoryImpl -> JpaProfileRepository
```

Add a separate adapter only when a technology boundary is really needed.
