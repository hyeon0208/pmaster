# Features Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not load first-screen data with `useEffect` in a Client Component. Load it in a Server Component.

```tsx
'use client'
export function HealthStatus() {
  const [health, setHealth] = useState(null)
  useEffect(() => { fetch('/api/v1/health').then((r) => r.json()).then(setHealth) }, [])
}
```

Source: https://nextjs.org/docs/app/getting-started/fetching-data
