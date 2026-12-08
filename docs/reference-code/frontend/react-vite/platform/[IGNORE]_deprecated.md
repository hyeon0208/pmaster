# Platform Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not call an outside SDK directly from a feature.

```ts
window.navigator.share({ url })
```

The platform adapter handles support detection and failures in one place.
