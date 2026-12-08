# Platform Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

Wrap browser and outside SDK calls in small adapters.

```ts
export function getShareUrl(): string {
  return window.location.href
}
```

Features call only these adapters.
