# Shared Context

`shared`에는 도메인과 feature에 의존하지 않는 API client, UI, 타입, utility만 둔다.

```ts
export class ApiError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
  }
}
```
