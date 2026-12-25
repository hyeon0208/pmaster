# Integrations Ignore
<!-- updated: 2026-12-25 -->

Do not call an outside SDK directly from a feature.

```ts
window.navigator.share({ url })
```

The adapter in `integrations` handles support detection and failures in one place.
