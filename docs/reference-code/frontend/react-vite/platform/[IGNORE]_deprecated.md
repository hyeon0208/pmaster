# Platform Ignore
<!-- updated: 2026-12-08 -->

Do not call an outside SDK directly from a feature.

```ts
window.navigator.share({ url })
```

The platform adapter handles support detection and failures in one place.
