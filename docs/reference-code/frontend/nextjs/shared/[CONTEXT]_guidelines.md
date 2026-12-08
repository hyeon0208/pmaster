# Shared Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

`shared` holds only the API client, UI, types and utilities that do not depend on a domain or feature. API types come from `shared/api/schema.d.ts`, generated from `backend/openapi.json` (`npm run check:api` checks it).

The API address comes from a server-only environment variable (`API_BASE_URL`, no `NEXT_PUBLIC_` prefix). Failures are normalized to `ApiError`.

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

Sources: https://nextjs.org/docs/app/guides/environment-variables, https://openapi-ts.dev
