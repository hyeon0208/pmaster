# stack-structure 진행 기록

T-150: 폴더 구조를 고른 기술 스택에 맞추기.

- 2026-12-25 task: T-150
- 2026-12-25 reviewers: 1 (by hyeonjun)
- 2026-12-25 이번에는 기획만 함(hyeonjun). 구현, PR, push는 하지 않음
- 2026-12-25 확인: Next.js 16.4.6의 설치된 공식 문서. 출처는 intent의 표
- 2026-12-25 확인: 임시 폴더에 새 틀의 사본으로 고른 구조를 만들어 돌림. `next build`, `tsc`, 검사, Vitest 통과. 액션 파일에 `'use server'`와 `server-only`를 함께 써도 화면에서 쓸 수 있음
- 2026-12-25 확인: `'use client'` 화면이 서비스를 가져오거나, 서비스와 액션을 함께 내보내는 `index.ts`에서 액션만 가져오거나, `page.tsx`가 `client-only` 파일을 가져오면 `next build`가 실패함. `'use client'`가 없는 화면이 서비스를 가져오면 통과함
- 2026-12-25 확인: 검사 세 가지가 타입만 가져오기, `import()`, 같은 폴더, 다시 내보내기까지 잡음(`eslint-plugin-boundaries` 7.4.5). 같은 폴더를 보려면 `checkInternals`를 켜야 함
- 2026-12-25 확인: Vitest는 `server-only`를 찾지 못하므로 `next/dist/compiled/server-only/empty.js`로 이어 주고 `resolve.tsconfigPaths`를 켜야 함. 새 패키지는 필요 없음
- 2026-12-25 확인: 설치 화면 80x24에서 모든 안내와 함께 들어가는 그림은 Next.js가 한국어 7, 영어 6, 중국어 8줄, React + Vite가 8, 7, 9줄
- 2026-12-25 완료 기준 파일은 아직 커밋하지 않음. 실패하는 시험과 함께 커밋해야 하므로 작업 폴더에만 둠
- 2026-12-25 review: plan 1 reviewers, 11 findings (9 fixed), 나머지 2개는 사람에게 물음(intent의 "사람에게 물을 것")
- 2026-12-25 검토 뒤 바뀐 기준: `sst-components`, `sst-repository`, `sst-server-only`, `sst-guide`, `sst-screen`, `sst-update`의 단계. 확인 명령은 그대로
- 2026-12-25 확인: 검토의 지적을 임시 사본과 코드에서 다시 봄. `src/utils`의 파일로 검사를 돌아가는 길은 `no-unknown-files`와 `no-unknown-dependencies`로 막힘
- 2026-12-25 남은 것: verify의 "구현 전에는 실패해야 함" 확인은 저장소 바로 아래 폴더의 `node_modules`만 이어 주어(`red.mjs`의 `linkNodeModules`), `templates/frontend/nextjs`에서는 패키지가 없어서 실패한 것도 맞게 실패한 것으로 봄. 이 작업은 실제로 실패한 까닭을 여기에 적음. 고치는 것은 다른 작업
