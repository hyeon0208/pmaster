# github-setup 진행 기록

명령 하나로 GitHub 저장소를 만들고, 처음 올리고, main 보호 규칙을 건다.

- 2026-12-28 task: T-146
- 2026-12-28 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-28 risky: 코드를 GitHub에 올리고 main의 보호 규칙을 거는 명령이고, guard를 고침
- 2026-12-28 decision: 명령은 `scripts/pmx-config github [주인/이름]` — 사람만 치는 설정 명령이 모여 있고 모든 프로젝트에 있음. 의견 셋이 같음 (by 자율 작업)
- 2026-12-28 decision: 저장소를 만들기 전에 올릴 커밋의 비밀 값을 검사하고, 나오거나 검사하지 못하면 멈춤 — 올라간 것은 되돌릴 수 없음. 의견 셋이 같음 (by 자율 작업)
- 2026-12-28 decision: 이미 있는 규칙은 그대로 두고, 이 도구가 건 것과 똑같은 규칙만 PR이 필수가 된 뒤에 더 엄격하게 바꿈 — 규칙을 거는 API는 규칙을 통째로 바꿈. 의견 셋이 같음 (by 자율 작업)
- 2026-12-28 decision: 이름은 `<로그인>/<폴더 이름>`, Enter는 비공개, 이미 있는 이름이면 멈춤 — 묻는 것은 공개·비공개뿐이라는 요청 (by 자율 작업)
- 2026-12-28 decision: 규칙을 걸 수 없는 요금제는 고르기 전에 알리고 성공으로 끝냄 — 자율 작업은 규칙 없이도 시작함. 의견 셋이 같음 (by 자율 작업)
- 2026-12-28 decision: 새 프로젝트의 설정 화면은 이 명령을 보이기만 하고 더 묻지 않음 — Enter를 이어 누르다 공개되면 안 됨. 의견 셋이 같음 (by 자율 작업)
- 2026-12-28 decision: 비어 있는 공개 저장소에 올릴 때만 한 번 더 물음 — 위험을 보는 의견을 받아들임 (by 자율 작업)
- 2026-12-28 review: plan 2 reviewers, 15 findings (12 fixed)
- 2026-12-29 decision: guard가 AI의 `gh repo create`, 공개로 바꾸기, 지우기를 `git.autoPush`와 상관없이 막음 — 새 명령만 막으면 AI가 검사와 질문 없이 공개할 수 있음. 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: 비어 있는 origin이 다른 계정이나 조직의 것이면 비공개여도 한 번 물음 — 엉뚱한 곳에 올라간 코드는 되돌릴 수 없음 (by 자율 작업)
- 2026-12-29 decision: 우리 것과 똑같은 규칙은 누가 걸었는지 모르더라도 PR이 필수인 프로젝트면 더 엄격하게 바꿈 — 막던 것은 그대로 막고, 먼저 올리고 나중에 자율 작업을 켜는 순서에서 규칙이 약한 채로 남지 않음 (by 자율 작업)
- 2026-12-29 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-29 red: github-setup.test.mjs의 8개 항목이 모두 실패함 (`githubSetup is not a function`, guard가 막지 않음, 안내에 명령이 없음)
- 2026-12-29 decision: 명령의 설명은 새 위키 페이지 `docs/wiki/architecture/github-setup.md`에 둠 — `autonomous-start.md`는 이미 길고 다루는 것이 다름 (by 자율 작업)
- 2026-12-29 decision: 실패하는 테스트 커밋 뒤에 guard 테스트의 예 하나(GraphQL `updateRepository`)를 `gh api`의 전체 주소와 `gh -R… repo delete`로 바꿈 — 그 요청은 공개 범위를 바꾸지 못하고 설명을 고치는 것이라 막을 까닭이 없음. 완료 기준은 그대로 (by 자율 작업)
- 2026-12-29 decision: 남은 것은 T-232로 적음 — 이 작업의 목표에는 필요 없음 (by 자율 작업)
- 2026-12-29 build: 8개 항목의 테스트 33개 통과. guard, 설정 화면, 연결, 스킬, 위키 테스트와 `npm run check:docs`, `npm run check:config` 통과
- 2026-12-29 self-correct: nothing due
- 2026-12-29 확인 못 함: 실제 GitHub에서 저장소 만들기, 올리기, 규칙 걸기 (가짜 `gh`와 `ssh`로만 확인함)
- 2026-12-29 확인 못 함: https 주소로 올릴 때 `gh` 로그인이 쓰이는지
- 2026-12-29 확인 못 함: main과 dev를 함께 올렸을 때 GitHub가 고르는 기본 브랜치
- 2026-12-29 확인 못 함: en, zh 글을 원어민이 읽어 보지 않음
