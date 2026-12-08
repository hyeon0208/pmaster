# Features Ignore
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BIGNORE%5D_deprecated.ko.md)

Do not import another feature's internal files directly.

```ts
import { useSession } from '../session/useSession'
```

When needed, the target feature offers a narrow public API from its `index.ts`.
