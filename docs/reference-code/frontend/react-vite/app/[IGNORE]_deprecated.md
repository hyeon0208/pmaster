# App Ignore
<!-- updated: 2026-12-08 -->

Do not store user state in a global module variable.

```ts
export let currentUser: User | null = null
```

Keep the state you need in a provider or in the chosen server-state boundary.
