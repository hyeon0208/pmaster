# Testing Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not check implementation details in the JUnit style, and do not set up Spring differently in each test.

```kotlin
verify(exactly = 1) { repository.save(any()) }
```

Check return values, exceptions, HTTP status and data state rather than how many times a repository was called. Controller and service tests do not bypass the shared base tests.
