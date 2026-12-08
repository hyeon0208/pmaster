# Features Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

feature는 `src/features/<이름>/`에 두고 밖으로는 `index.ts`로만 내보낸다(react-vite와 같은 규칙, lint가 막음). 한 feature 안에 API 함수(`api.ts`), 표시 컴포넌트, 데이터를 불러오는 async Server Component를 둔다.

async Server Component는 Vitest로 단위 테스트할 수 없으므로 데이터를 불러와 동기 표시 컴포넌트에 넘기는 얇은 loader로 둔다. 테스트는 표시 컴포넌트와 API 함수에 쓴다.

```tsx
import { connection } from 'next/server'
import { getHealth, type Health } from './api'
import { HealthStatus } from './HealthStatus'

export async function HealthSection() {
  // Defers the call to request time so next build does not need a running API.
  await connection()
  let health: Health | null = null
  try {
    health = await getHealth()
  } catch {
    health = null
  }
  return <HealthStatus health={health} />
}
```

변경 요청은 Server Action(`'use server'` 파일의 async 함수)으로 보낸다. action 안에서 입력을 검증하고 권한을 확인한 뒤 API를 부르고, 바뀐 화면은 `revalidatePath`·`revalidateTag`로 갱신한다. action은 공개 HTTP 엔드포인트처럼 다룬다.

출처: https://nextjs.org/docs/app/guides/testing/vitest, https://nextjs.org/docs/app/getting-started/mutating-data, vercel/next-learn dashboard
