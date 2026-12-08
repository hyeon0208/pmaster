# Domain Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

기본적으로 JPA Entity가 도메인 클래스 역할도 담당한다. Entity는 `BaseEntity`를 상속해 `createdAt`, `updatedAt`을 JPA auditing으로 관리하고, 상태와 도메인 행위를 함께 둔다.

```kotlin
@Entity
class ProfileEntity(
    @Column(nullable = false)
    private var name: String,
) : BaseEntity() {
    fun rename(newName: String) {
        require(newName.isNotBlank()) { "이름은 비어 있을 수 없습니다." }
        name = newName
    }
}
```

Entity와 별도 도메인 모델의 분리는 대규모 서비스에서 영속 모델과 규칙이 실제로 독립적으로 복잡해질 때만 제안하고 승인받는다.
