# Shared Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

서버에서만 쓰는 API 주소나 비밀값에 `NEXT_PUBLIC_` 접두어를 붙이지 않는다. 브라우저 번들에 들어간다.

```ts
const baseUrl = process.env.NEXT_PUBLIC_API_SECRET_URL
```

출처: https://nextjs.org/docs/app/guides/environment-variables
