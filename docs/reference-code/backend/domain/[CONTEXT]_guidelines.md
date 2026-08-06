# Domain Context

Entity는 영속 상태와 자체 규칙만 가진다.

```kotlin
fun complete() {
    check(status == Status.PENDING) { "완료할 수 없는 상태입니다." }
    status = Status.COMPLETED
}
```

업무 의미가 있는 시각은 Entity에 두고 현재 시각은 주입된 `Clock`에서 받는다.
