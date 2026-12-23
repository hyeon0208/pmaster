# Pages Ignore
<!-- updated: 2026-12-08 -->

Do not handle API details directly in a page.

```tsx
fetch('/api/v1/profile').then((response) => response.json())
```

Use the feature's public entry point and the shared API boundary.
