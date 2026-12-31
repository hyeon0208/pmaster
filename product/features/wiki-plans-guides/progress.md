# wiki-plans-guides 진행 기록

T-249: 끝난 기획서 옮기기, 디자인, 기획, 전문 지침.

- 2026-12-31 task: T-249 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트 한 파일뿐이고, 지우는 문서는 git 기록에 남음. 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 지침은 `docs/wiki/architecture/guides.md`, 이슈·PR·릴리즈 글의 틀은 `docs/wiki/architecture/writing-templates.md`에 새로 적음 — 설명하는 페이지가 없었고, 고치는 코드가 서로 다름 (by 자율 작업)
- 2026-12-31 decision: `rule-map.md`는 남기고 `mockup.html`, `drafts/`, `comparison/`은 지움 — 앞의 것은 테스트가 읽음. 나머지는 읽는 것이 없고 만들어진 것이나 배운 점이 대신함 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0017, 0028, 0051, 0052, 0053에 없는 결정은 결정 페이지에 적음 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 완료 기준을 쓸 때 놓친 것: docs guard는 `docs/`의 파일에 아무 문서도 요구하지 않아(`docs-index.mjs`의 `FREE`), 기준 `read-before-change`의 "docs/experts/의 지침" 줄이 페이지만으로는 지켜지지 않음. 리더가 확인하지 않고 적음
- 2026-12-31 decision: 기준과 시험은 그대로 두고 `FREE`에서 `docs/experts/`만 뺌 — 의견 3개가 같음. 읽을 것이 늘 뿐이고 정규식 한 곳임. `docs/` 전체를 빼면 위키를 고칠 때마다 기능의 문서를 읽게 되고, 시험이 그 줄을 보지 않게 하면 기준을 속이는 것이고, 스스로 풀 수 있어 BLOCKED도 아님 (by 자율 작업)
- 2026-12-31 size: 작은 작업이 아니게 됨 — hook이 읽는 코드를 고침. 그래서 `scripts/pmx-auto decide`와 기획 검토를 함
- 2026-12-31 risky: 문서를 읽게 하는 hook의 규칙을 고침
- 2026-12-31 review: plan 1 reviewers, 5 findings (5 fixed)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업 (기획 검토로 고친 intent. 완료 기준은 그대로)
- 2026-12-31 compare: 6eb4f2fb 원본 20개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 13, 틀림 12, 고치지 않은 빈틈의 꼴 0. 고친 뒤 다시 봄: 빠짐 0, 틀림 2. 그것도 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-31 확인: 완료 기준이 보지 않는 것을 직접 봄. 기획서가 아닌 파일 3종(`mockup.html`, `drafts/`, `comparison/`)을 지웠고, 지운 파일을 가리키는 곳이 저장소에 없으며(`wiki-*` 기능의 기록만 예외), 지침 7개와 세 언어의 틀 12개 모두에 새 페이지를 요구함
- 2026-12-31 wiki: docs/wiki/architecture/design-canvas.md, docs/wiki/architecture/guides.md, docs/wiki/architecture/landing.md, docs/wiki/architecture/pmx-update-safety.md, docs/wiki/architecture/writing-templates.md, docs/wiki/decisions/design-and-guides.md, docs/wiki/lessons/design-and-guides.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인: 완료 기준 3개, 위키·작업 목록·옮긴 기능을 읽는 시험 파일 75개(1297개 모두 통과, 원본을 지운 뒤에 돌림), `npm run check:docs`와 `check:config`
- 2026-12-31 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
