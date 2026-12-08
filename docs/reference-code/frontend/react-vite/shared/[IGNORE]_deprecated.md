# Shared Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not import features from `shared`.

```ts
import { ProfileFeature } from '../../features/profile'
```

When something needs sharing, split it into a small API with no feature dependency.
