# Features Ignore
<!-- updated: 2026-12-08 -->

Do not import another feature's internal files directly.

```ts
import { useSession } from '../session/useSession'
```

When needed, the target feature offers a narrow public API from its `index.ts`.
