# wiki-plans-update-status 진행 기록

T-251: 끝난 기획서 옮기기, 업데이트, 기록 정리, 작업 목록과 이어 하기.

- 2026-12-31 task: T-251 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트뿐이고 동작은 그대로임. 지우는 문서는 git 기록에 남고, 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 새 페이지 2개(문서 guard, 쌓이는 기록)를 만들고 나머지는 있는 페이지에 더함 — 두 코드를 설명하는 페이지가 없었음 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0003~0006, 0008~0014, 0029에 없는 결정은 결정 페이지에 적음 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 compare: 99839c5b 원본 18개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 작게 빠진 이유와 규칙 7, 틀림 3, 보이지 않은 빈틈 4. 고친 뒤 다시 봄: 틀림 2. 그것도 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-31 wiki: docs/wiki/architecture/docs-guard.md, docs/wiki/architecture/records.md, docs/wiki/architecture/pmx-update.md, docs/wiki/architecture/pmx-update-safety.md, docs/wiki/architecture/status-and-resume.md, docs/wiki/architecture/verify.md, docs/wiki/decisions/update-and-records.md, docs/wiki/lessons/update-and-records.md, docs/adr/0003-docs-read-from-transcript.md, docs/adr/0004-same-failure-count-from-evidence.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인: 완료 기준 3개와, 위키·작업 목록·보호 표·업데이트·기록·이어 하기의 시험 파일 35개(시험 365개, 원본을 지운 뒤에 돌림)가 모두 통과함. `npm run check:docs`와 `check:config`도 통과함
- 2026-12-31 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
