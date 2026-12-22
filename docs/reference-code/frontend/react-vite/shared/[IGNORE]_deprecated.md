# Shared Ignore
<!-- updated: 2026-12-08 -->

Do not import features from `shared`.

```ts
import { ProfileFeature } from '../../features/profile'
```

When something needs sharing, split it into a small API with no feature dependency.
