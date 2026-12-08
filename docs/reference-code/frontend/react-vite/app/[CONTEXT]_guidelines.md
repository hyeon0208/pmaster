# App Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

`app` holds only startup, providers, the router and the global error boundary.

```tsx
export function App() {
  return <AppProviders><AppRouter /></AppProviders>
}
```

Do not put page or feature product logic in this layer.
