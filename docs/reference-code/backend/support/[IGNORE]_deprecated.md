# Support Ignore

Service와 ExceptionHandler에서 같은 예외를 중복 ERROR 로그로 남기지 않는다.

```kotlin
catch (exception: Exception) {
    logger.error("실패", exception)
    throw exception
}
```

최종 처리 계층만 예상하지 못한 시스템 예외를 기록한다.
