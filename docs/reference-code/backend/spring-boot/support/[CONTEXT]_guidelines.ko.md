# Support Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

`support`에는 서비스 도메인에 의존하지 않고 다른 프로젝트에서도 그대로 재사용할 수 있는 공통 클래스를 둔다. 템플릿은 `BaseEntity`, `JpaAuditingConfiguration`, `TimeConfiguration`, `GlobalExceptionHandler`를 제공한다.

```kotlin
@MappedSuperclass
@EntityListeners(AuditingEntityListener::class)
abstract class BaseEntity {
    @CreatedDate
    lateinit var createdAt: LocalDateTime
        protected set

    @LastModifiedDate
    lateinit var updatedAt: LocalDateTime
        protected set
}
```

예외는 `GlobalExceptionHandler`에서 한 번만 HTTP 응답으로 변환한다. 운영 로그는 구조화 로그로 남기고 민감 정보를 기록하지 않는다.
