# wiki-plans-projects 진행 기록

T-250: 끝난 기획서 옮기기, 새 프로젝트와 연결, 앱, 스택, GitHub.

- 2026-12-31 task: T-250 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트 두 파일뿐이고 동작은 그대로임. 지우는 문서는 git 기록에 남고, 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 새 페이지 5개(새 프로젝트, 연결, `.env`, AI에게 맡기는 단계, Next.js 구조)를 만들고 나머지는 있는 페이지에 더함 — 고치는 코드가 서로 다르고, 설명하는 페이지가 없었음 (by 자율 작업)
- 2026-12-31 decision: `setup-wizard/demo.mjs`는 원본과 함께 지움 — 읽는 것이 없고 만들어진 설정 화면이 대신함 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0026, 0028, 0040, 0045, 0048, 0049, 0054, 0056, 0059에 없는 결정은 결정 페이지에 적음 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 compare: 914070dc 원본 27개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 12, 틀림 10, 고치지 않은 빈틈의 꼴 1(전부터 있던 `github-setup.md`의 한 줄도 종류만 남김). 고친 뒤 다시 봄: 빠짐 0, 틀림 1, 빈틈의 꼴 1. 그것도 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-31 wiki: docs/wiki/architecture/adopt.md, docs/wiki/architecture/ai-level.md, docs/wiki/architecture/app-list.md, docs/wiki/architecture/env-files.md, docs/wiki/architecture/github-setup.md, docs/wiki/architecture/new-project.md, docs/wiki/architecture/nextjs-structure.md, docs/wiki/architecture/split-work.md, docs/wiki/decisions/projects.md, docs/wiki/lessons/projects.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인: 완료 기준 3개, 위키·작업 목록·보호 표를 읽는 시험과 새 프로젝트·연결·GitHub 시험 파일 38개(원본을 지운 뒤에 돌림). 처음에는 새 페이지의 링크 하나를 위키 시험 둘이 막아 고쳤고, 다시 돌려 모두 통과함. `npm run check:docs`와 `check:config`도 통과함
- 2026-12-31 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
