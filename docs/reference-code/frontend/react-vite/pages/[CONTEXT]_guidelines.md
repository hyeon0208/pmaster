# Pages Context
<!-- updated: 2026-12-08 -->

A page only assembles a route.

```tsx
export function ProfilePage() {
  return <ProfileFeature />
}
```

Pages make no HTTP calls, hold no calculation rules and do not reach into another feature's internal files.
