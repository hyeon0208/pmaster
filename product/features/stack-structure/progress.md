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
- 2026-12-25 approved: intent and acceptance (9 items) by hyeonjun, 원문 "추천데로"
- 2026-12-25 승인할 때 사람이 본 것: 승인 요청의 B 구조와 추천, AI가 더한 검사, 완료 기준 9개, 보호 파일 목록, `nxa-guide`의 낱말 변경("features 문서"가 "components 문서"로)
- 2026-12-25 approval: 보호 파일 변경 by hyeonjun: `templates/frontend/nextjs/`의 `eslint.rules.js`, `eslint.config.mjs`, `eslint-rules.test.ts`, `eslint-fixtures/`, `frontend/`와 `examples/example-domain/frontend/`의 `eslint.rules.js`, `eslint-rules.test.ts`, `eslint-fixtures/`, `scripts/lib/install/screen/text.mjs`, `.claude/skills/`의 `pmx-start`, `fe-feat`의 `SKILL.md`
- 2026-12-25 답 by hyeonjun: 레포지토리는 같은 기능의 서비스만 부름. 질문 1은 추천 대신 "들어오는 곳" 표로 정함. 사람이 바로잡은 말: "app/api/…/route.ts가 우리 내부 서버 컨트롤러 코드도 정의되는데 너가 외부 API만 정의한다고 했다"
- 2026-12-25 승인 뒤 바뀐 기준: `sst-guide`에 "들어오는 곳" 표의 단계 하나를 더함(hyeonjun이 승인함). 확인 명령과 나머지는 그대로
- 2026-12-25 최신 main(0141176) 위로 옮김. 겹친 것은 `TASKS.md`의 줄 자리뿐
- 2026-12-25 red: 최신 main(0141176) 위에서 기준 9개가 모두 실패함. 까닭: `sst-components`, `sst-repository`, `sst-app`은 검사 설정에 새 규칙(`knownFolders`)이 아직 없음, `sst-server-only`는 `server-only`를 요구하지 않고 새 폴더가 없음, `sst-project`는 `components` 폴더가 없음, `sst-guide`는 새 절이 없음, `sst-screen`은 그림이 없음, `sst-integrations`는 `integrations`가 아무 규칙에도 없음, `sst-update`는 `fe-feat`에 옛 자리가 적혀 있음. 패키지가 없어서 실패한 것은 없음
- 2026-12-25 구현: 새 Next.js 틀, 검사 규칙, 참고 문서, 설치 화면의 그림, `pmx-start`와 `fe-feat`, React + Vite의 `integrations`, ADR 0040, CHANGELOG, README 세 개
- 2026-12-25 확인: 기준 9개 가운데 8개 통과. `sst-integrations`는 옛 견본 폴더 `platform/`이 남아 있어 실패함. 보호 파일이라 사람이 지움
- 2026-12-25 확인: 참고 문서의 예시 코드를 임시 사본에 넣어 `next build`, `tsc`, 검사가 통과함
- 2026-12-25 review: code 1 reviewers, 7 findings (7 fixed)
- 2026-12-25 같은 검토자가 ae6a72e까지 다시 읽고 남은 지적이 없다고 함. 옛 견본을 지우면 내용이 바뀌므로 확인 줄과 key는 그 뒤에 적음
- 2026-12-25 멈춘 곳: 사람이 옛 견본 8개를 지우는 명령을 실행하기를 기다림. 다음: 기준 9개 다시 확인, 커밋, `TASKS.md` 완료, 다시 읽기, PR
- 2026-12-25 사람(hyeonjun)이 옛 견본 8개를 지움. 남은 일은 맥북에서 이어 함(사람의 말: "맥북 에서한다고")
- 2026-12-25 최신 main(b8264d7) 위로 옮김. 겹친 것은 자동으로 만드는 목차뿐이고, main의 새 자리(`docs/wiki/index.md`)를 따름
- 2026-12-25 확인: 기준 9개 모두 통과. 관련 시험, 화면 프로젝트 셋의 lint, test, build, `check:docs` 통과
- 2026-12-25 review: code 1 reviewers, 3 findings (2 fixed), 새 검토자(앞 검토자는 다른 컴퓨터에 있었음). 남은 1개는 승인 범위 밖의 새 검사라 T-152로 등록
- 2026-12-25 self-correct: nothing due
- 2026-12-25 re-review: CLEAR (content:fa2078a7690c)
- 2026-12-25 최신 main(1b001ac)을 합침(사람이 `git merge`를 실행). 겹친 것은 `TASKS.md`와 자동 목차뿐이고 양쪽 줄을 모두 살림. 다른 세션이 T-151을 먼저 써서 우리가 등록한 것은 T-153으로 바꿈
- 2026-12-25 확인: 합친 뒤 기준 9개와 관련 시험 다시 통과
- 2026-12-25 re-review: CLEAR (content:25dc340f5874)
