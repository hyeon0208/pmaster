# leave-decisions 진행 기록

T-110: 자율 작업이 사람이 정할 작업을 빼고 이유를 보임.

- 2026-12-26 task: T-110
- 2026-12-26 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: 작지 않음 — 자율 작업이 무엇을 해도 되는지 막는 검사임 (by 자율 작업)
- 2026-12-26 읽은 문서: TASKS.md T-110, product/PRODUCT.md, docs/wiki/architecture/autonomous-*.md, docs/wiki/policy/autonomous-merge.md, docs/wiki/features/autonomous-work.md, pmx-run·pmx-plan·pmx-review·pmx-auto 스킬
- 2026-12-26 decision: 목록 전체를 거절하지 않고 그 작업만 빼서 시작 화면에 보임 — 의견 2대 1, 화면 글은 [시작]에 묶여 모델이 빠뜨릴 수 없음 (by 자율 작업)
- 2026-12-26 decision: 사람이 정할 작업에 depends로 걸린 작업도 뺌, 끝난 작업 너머는 보지 않음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-26 decision: 확인이 남았다는 것은 정해진 말로만 읽고 pmx-plan의 틀에 그 말을 적음 — 의견 셋 일치, 옛 기획을 잘못 막지 않음 (by 자율 작업)
- 2026-12-26 decision: 작업 파일로 예외를 두는 길은 만들지 않음 — 의견 셋 일치, 그 파일은 모델이 씀 (by 자율 작업)
- 2026-12-26 decision: 이 폴더와 origin/main의 기록을 모두 보고 한쪽이라도 말하면 뺌 — 리더는 origin/main에서 시작함, 잘못 빼도 화면에 이유가 보임 (by 자율 작업)
- 2026-12-26 decision: 자율 작업이 정한 되돌리기 어려운 결정은 `확인 자율 작업 <날짜>`로 적고 막지 않음 — 의견 둘과 기획 검토가 같음 (by 자율 작업)
- 2026-12-26 review: plan 2 reviewers, 14 findings (11 fixed)
- 2026-12-26 approved: acceptance (bug, 5 items) by 자율 작업
- 2026-12-26 red: `test: leave-decisions acceptance criteria` — 테스트 6개가 고치기 전 코드에서 모두 실패
- 2026-12-26 fix: `person-decides.mjs`를 더하고 `prepare`가 사람이 정할 작업을 뺌. 실제 `TASKS.md`로 돌려 보니 표시 줄을 본문에서 말하는 기획(이 기능의 것)을 잘못 빼서, 한 줄로 따로 있는 표시만 보게 고치고 테스트를 더함. 기획 93개 가운데 걸리는 것은 `fullstack` 하나
- 2026-12-27 verify: 완료 기준 5개 통과. 관련 테스트 파일 78개를 돌림. 실패 둘: `no-stray-korean`(정해진 말을 글 표로 옮겨 고침, 다시 통과), `main-ci-by-name`(T-169의 기다리는 시간 문제, 따로 돌리면 통과). 마지막 코드로 `prepare`를 쓰는 파일을 다시 돌려 통과. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음 (human interventions: 0, none)
- 2026-12-27 확인 못 함: 실제 Claude Code 창에서 뺀 작업이 여럿일 때 시작 화면이 어떻게 보이는지
- 2026-12-27 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-27 self-correct: nothing due
- 2026-12-27 note: main(#166) 위로 rebase함. `TASKS.md`의 완료 목록만 충돌했고 두 쪽의 줄(T-153, T-110)을 모두 남김. 완료 기준은 바뀌지 않음. 완료 기준 5개와 관련 테스트 파일 16개, `npm run check:docs`, `npm run check:config` 통과 (human interventions: 0, none)
- 2026-12-27 note: main(#171) 위로 rebase함. `TASKS.md`의 완료 목록만 충돌했고 두 쪽의 줄(T-185, T-110)을 모두 남김. 완료 기준은 바뀌지 않음
- 2026-12-27 fix: 1회차 검토의 지적. 치명적 둘: 이 폴더와 origin/main의 기록을 하나로 합쳐 `depends`가 한쪽에서 다른 쪽으로 이어짐(fresh-2-r1-1, bugs-1-r1-4), 끝난 작업은 목록에 있어도 거기서 멈춤(fresh-2-r1-2). 그 밖: 번호를 아는 작업은 제목으로 찾지 않음(bugs-1-r1-1), 화면에 `git pull`을 적음(r1-2), 확인이 남았다는 말의 꼴을 더 읽음(r1-3), `depends`의 소문자 번호(r1-5의 일부). 지적마다 테스트가 고치기 전에 실패하고 고친 뒤 통과함
- 2026-12-27 decision: 보통 작업의 번호에 결정 작업의 제목을 단 것(bugs-1-r1-5의 나머지)은 고치지 않고 T-192에 적음 — 제목의 번호까지 보면 "T-2에서 남긴 것" 같은 보통 작업을 잘못 뺌(bugs-1-r1-1), 제목은 화면에 보임 (by 자율 작업)
- 2026-12-27 decision: 백틱 안의 확인 말은 그대로 세지 않음 — 승인된 완료 기준이 그렇게 정함. `pmx-plan`에 기획에는 백틱 없이 적으라고 더함 (by 자율 작업)
- 2026-12-27 verify: 완료 기준 5개와 관련 테스트 파일 17개, `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음 (human interventions: 0, none)
- 2026-12-27 note: main(#174, #176) 위로 rebase함. `CHANGELOG.md`만 충돌했고 두 쪽의 항목을 모두 남김. 남긴 작업의 번호를 T-191에서 T-192로 바꿈(#176이 T-191을 먼저 씀). 완료 기준은 바뀌지 않음
