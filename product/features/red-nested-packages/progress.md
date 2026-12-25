# red-nested-packages 진행 기록

T-153: 깊은 폴더의 패키지도 이어 주기.

- 2026-12-26 task: T-153
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-153과 잰 결과로 말할 수 있음 (by 자율 작업)
- 2026-12-26 잰 것: Next.js 16.4.6의 `next build`는 링크된 `node_modules`를 깊은 폴더와 바로 아래 폴더에서 모두 거절하고(1로 끝남), 복사본에서는 됨. vitest와 eslint는 링크로도 됨. 복사는 542MB에 약 4초(APFS clone)
- 2026-12-26 review: plan 1 reviewers, 9 findings (7 fixed)
- 2026-12-26 의견: `scripts/pmx-auto decide`의 의견 셋이 모두 240초 안에 답하지 않음. 도구의 안내대로 더 작고 되돌리기 쉬운 쪽을 고름
- 2026-12-26 decision: 꺼낸 코드의 모든 폴더를 따라가 이어 줌 — 자리를 정해 두면 새 자리마다 같은 문제가 남 (by 자율 작업)
- 2026-12-26 decision: `next`가 있는 `node_modules`는 어느 깊이든 복사하고 나머지는 링크 — 링크는 `next build`가 거절함. 명령에 폴더 이름이 있을 때만 복사하면 스크립트를 거친 것을 놓침 (by 자율 작업)
- 2026-12-26 decision: 알아보지 못한 두 문구만 도구 문제 목록에 더함 — 폴더로 판정하면 관계없는 폴더가 막음. 경고로 알리기는 T-163 (by 자율 작업)
- 2026-12-26 decision: 복사가 실패하면 기준을 돌리지 않고 INCONCLUSIVE — 반쪽 설치의 실패는 뜻이 없음 (by 자율 작업)
- 2026-12-26 decision: lockfile이 달라도 지금 설치된 것을 씀 — 전과 같음. 막으면 패키지를 더하는 작업은 끝낼 수 없음 (by 자율 작업)
- 2026-12-26 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-26 red: `test: red-nested-packages acceptance criteria` — 새 테스트 8개가 고치기 전 코드에서 모두 실패. 그 뒤 테스트 준비 코드 하나를 고침(링크인 `node_modules`가 git에 커밋되던 것)이고, 고친 테스트도 고치기 전 코드에서 8개 모두 실패
- 2026-12-26 fix: `linkNodeModules`를 `bringNodeModules`로 바꿔 모든 폴더를 따라가고, `next`가 있으면 복사함. 도구 문제 목록에 문구 두 개를 더함
- 2026-12-26 verify: 완료 기준 3개(테스트 8개), 바꾼 코드를 거치는 기존 테스트 파일 21개, `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-26 verify: 실제 Next.js 템플릿을 깊은 폴더와 바로 아래 폴더에 두고 구현 전 확인을 돌림. 두 곳 모두 `next build`와 vitest가 됨(기준 3개에 15초, 둘을 함께 돌림)
- 2026-12-26 verify: 복사 도중 verify를 SIGTERM으로 멈추면 바로 끝나고 worktree, 프로세스, 임시 폴더가 남지 않음(멈춰 있는 가짜 `cp`)
- 2026-12-26 확인 못 함: Linux에서 새 테스트와 Next.js 복사에 걸리는 시간(macOS에서만 돌림, 새 테스트는 CI가 Linux에서 돌림)
- 2026-12-26 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-26 self-correct: nothing due
- 2026-12-26 1회차 검토(실행기): 치명적 1건, 작은 것 3건. 모두 맞아서 고침
- 2026-12-26 decision: 복사한 `node_modules`가 가리키는 프로젝트 안의 패키지에 git이 무시하는 결과물을 함께 복사 — 지금 패키지를 가리키게 하면 `next build`가 거절하고, 링크로 되돌리면 전처럼 빌드가 안 됨 (by 자율 작업)
- 2026-12-26 decision: 점으로 시작하는 이름과 불러올 자리가 없는 패키지의 결과물은 가져오지 않음 — 비밀 값(`.env`)을 임시 폴더에 두지 않고, 앱의 지금 빌드 결과가 구현 전 확인에 섞이지 않음 (by 자율 작업)
- 2026-12-26 fix: 복사 실패의 까닭·제한 시간·로그, 복사 중임을 알리는 기록, 읽기 전용 폴더가 있는 복사본 지우기를 더함
- 2026-12-26 verify: 실제 npm workspaces와 `file:` 의존성(Next.js 16.4.6)에서 vitest, `next build`, 구현이 없는 기준 3개를 견줌. 새 코드는 두 곳 모두 앞의 둘이 already passed, 마지막이 맞게 실패함. 검토한 커밋은 셋 다 틀렸고, 작업 전 코드는 `next build`가 틀림
- 2026-12-26 verify: 새 테스트 14개, 바꾼 코드를 거치는 테스트 파일 21개 통과. 코드를 일부러 열 가지로 망가뜨린 복사본에서 새 테스트가 모두 실패함. 실제 Next.js 템플릿의 `next build`도 다시 확인함 (human interventions: 0, none)
- 2026-12-26 2회차 검토(실행기): 치명적 2건, 중요 3건, 작은 것 4건. 치명적 2건은 1회차에 넣은 "결과물도 함께 복사"가 만든 것이라 그 방법을 걷어 냄. 위의 두 decision(결과물 복사, 점으로 시작하는 이름)은 아래로 바뀜
- 2026-12-26 decision: 꺼낸 코드에는 `node_modules` 말고 아무것도 가져오지 않고, 복사본에서 밖으로 나가는 링크는 지금 설치된 자리를 가리킴 — 무엇이 패키지·앱·결과물·비밀 값인지 짐작하지 않아도 되고, 이미 만든 구현이 섞이지 않으며, main보다 나빠지는 경우가 없음 (by 자율 작업)
- 2026-12-26 decision: 검토자가 권한 두 번째 복사본(`.red-packages/`)은 T-168로 남김 — 내부 패키지를 쓰는 `next build`까지 되지만, 저장소에서 돌린 vitest가 그 안의 테스트도 찾는 것을 확인함(테스트가 두 번 돎). 따로 정할 일 (by 자율 작업)
- 2026-12-26 decision: 그 커밋에 아직 없는 새 내부 패키지는 main처럼 지금 것이 보임 — 링크로 잇는 폴더도 같아서 함께 정해야 함. T-168 (by 자율 작업)
- 2026-12-26 verify: 실제 npm workspaces(Next.js 16.4.6)에서 기준 8개를 main과 견줌. 내부 패키지를 쓰지 않는 앱의 `next build`만 달라짐(맞는 실패로 셈 → already passed). 앱의 vitest, 구현이 없는 기준, `bin`만 있는 패키지, 패키지 자신의 기준 3개는 main과 같고 맞음. 내부 패키지를 쓰는 `next build`는 main과 같이 틀림
- 2026-12-26 verify: 새 테스트 15개, 바꾼 코드를 거치는 기존 테스트 파일 21개 통과. 코드를 일부러 열네 가지로 망가뜨린 복사본에서 새 테스트가 모두 실패함 (human interventions: 0, none)
