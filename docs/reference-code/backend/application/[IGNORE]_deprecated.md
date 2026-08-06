# Application Ignore

의미 없는 변환 계층을 만들지 않는다.

```text
Request -> Command -> Input -> Result -> Response
```

Service가 받은 Request DTO와 반환할 Response DTO를 직접 사용한다.
