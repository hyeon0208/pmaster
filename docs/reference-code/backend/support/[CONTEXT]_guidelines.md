# Support Context

예외는 한 곳에서 HTTP 응답으로 변환한다.

```kotlin
@RestControllerAdvice
class GlobalExceptionHandler {
    @ExceptionHandler(ProfileNotFoundException::class)
    fun handle(exception: ProfileNotFoundException): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(ErrorResponse("PROFILE_NOT_FOUND", "프로필을 찾을 수 없습니다."))
}
```

운영 로그는 상태 변화와 시스템 실패만 한국어 구조화 로그로 남긴다.
