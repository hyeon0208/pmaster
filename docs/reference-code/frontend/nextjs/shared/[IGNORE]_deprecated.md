# Shared Ignore

서버에서만 쓰는 API 주소나 비밀값에 `NEXT_PUBLIC_` 접두어를 붙이지 않는다. 브라우저 번들에 들어간다.

```ts
const baseUrl = process.env.NEXT_PUBLIC_API_SECRET_URL
```

출처: https://nextjs.org/docs/app/guides/environment-variables
