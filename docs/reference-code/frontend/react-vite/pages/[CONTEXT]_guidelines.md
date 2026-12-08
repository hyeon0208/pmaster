# Pages Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

A page only assembles a route.

```tsx
export function ProfilePage() {
  return <ProfileFeature />
}
```

Pages make no HTTP calls, hold no calculation rules and do not reach into another feature's internal files.
