# Shared Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

`shared` holds only the API client, UI, types and utilities that do not depend on a domain or feature.

```ts
export class ApiError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
  }
}
```
