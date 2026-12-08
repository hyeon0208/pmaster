# Features Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

Client Component에서 `useEffect`로 첫 화면 데이터를 불러오지 않는다. 첫 화면 데이터는 Server Component에서 불러온다.

```tsx
'use client'
export function HealthStatus() {
  const [health, setHealth] = useState(null)
  useEffect(() => { fetch('/api/v1/health').then((r) => r.json()).then(setHealth) }, [])
}
```

출처: https://nextjs.org/docs/app/getting-started/fetching-data
