# Platform Ignore

Server Component에서 `window`·`document`를 직접 쓰지 않는다. 서버 렌더링에서 실패한다.

```tsx
export default function Page() {
  return <p>{window.location.href}</p>
}
```

출처: https://nextjs.org/docs/app/getting-started/server-and-client-components
