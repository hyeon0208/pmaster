# Features Ignore
<!-- updated: 2026-12-08 -->

언어: [English](%5BIGNORE%5D_deprecated.md) | 한국어

다른 feature의 내부 파일을 직접 import하지 않는다.

```ts
import { useSession } from '../session/useSession'
```

필요하면 대상 feature의 좁은 공개 API를 `index.ts`에서 제공한다.
