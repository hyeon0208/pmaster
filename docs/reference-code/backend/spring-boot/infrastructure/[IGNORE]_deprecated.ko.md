# Infrastructure Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

단순 위임용 Repository interface와 구현체를 만들지 않는다.

```text
ProfileRepository -> ProfileRepositoryImpl -> JpaProfileRepository
```

기술 경계가 실제로 필요한 경우에만 별도 adapter를 도입한다.
