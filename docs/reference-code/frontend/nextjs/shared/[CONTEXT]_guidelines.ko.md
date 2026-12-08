# Shared Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

`shared`에는 도메인과 feature에 의존하지 않는 API client, UI, 타입, utility만 둔다. API 타입은 `backend/openapi.json`에서 생성한 `shared/api/schema.d.ts`를 쓴다(`npm run check:api`가 확인).

API 주소는 서버 전용 환경 변수(`API_BASE_URL`, `NEXT_PUBLIC_` 접두어 없음)로 받는다. 실패는 `ApiError`로 정규화한다.

```ts
export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

const baseUrl = () => process.env.API_BASE_URL ?? 'http://localhost:8080'

export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`)
  if (!response.ok) throw new ApiError(response.status, `request failed: ${response.status}`)
  return (await response.json()) as T
}
```

출처: https://nextjs.org/docs/app/guides/environment-variables, https://openapi-ts.dev
