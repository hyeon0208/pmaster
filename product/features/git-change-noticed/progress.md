# git-change-noticed 진행 기록

T-164: 자율 작업이 쓰는 git 설정이 바뀐 것을 빠짐없이 알아채기.

- 2026-12-29 task: T-164
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: 작지 않음 — 실행기의 멈춤과 재개를 정하는 코드이고 150줄을 넘음 (by 자율 작업)
- 2026-12-29 읽은 문서: product/PRODUCT.md, TASKS.md T-164, docs/wiki/architecture/autonomous-{runner,parallel,resume,sessions}.md, docs/adr/0032, product/features/{shared-git-restore,split-work-run,leader-no-git-login}, pmx-run·pmx-plan·pmx-review 스킬
- 2026-12-29 decision: 처음 상태는 작업의 코드가 도는 단계가 하나라도 있는 동안 둠 — 의견 셋 일치, CI를 기다리는 동안까지 넓히면 사람이 바꾼 설정을 되돌림 (by 자율 작업)
- 2026-12-29 decision: `.git/hooks`의 파일은 설정처럼 되돌리고 계속함 — 의견 셋 일치, 남겨 두면 사람의 다음 커밋이 그 코드를 돌리고, 멈추면 흔한 도구로도 밤이 끝남 (by 자율 작업)
- 2026-12-29 decision: 설치가 켠 git hook은 되돌리고 로그와 보고서의 작업 내역에만 적음 — husky나 lefthook을 쓰는 프로젝트의 보고서마다 문제로 나오지 않게 함. 문제 칸에도 적자는 의견 둘은 이렇게 일부만 받음 (by 자율 작업)
- 2026-12-29 decision: 재개할 때 origin과 다른 remote의 주소나 저장소의 로그인 설정이 다르면 거절함 — 주소는 의견 셋, 로그인 설정은 의견 둘. 재개가 사람의 로그인을 그리로 가져감 (by 자율 작업)
- 2026-12-29 decision: 홈의 설정과 그 밖의 설정이 다르면 이어 가고 이름만 알림 — 다른 프로그램도 바꾸고, 로그인을 고치고 이어 가는 것이 정상 흐름임 (by 자율 작업)
- 2026-12-29 decision: 단계 사이에 바뀐 것은 되돌리지 않고 보고서에 이름을 적음 — 기획 검토의 두 자리가 모두 로그만으로는 모자란다고 함 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 12 findings (11 fixed)
- 2026-12-29 approved: intent and acceptance (7 items) by 자율 작업
- 2026-12-29 red: `test: git-change-noticed acceptance criteria` — 일곱 항목의 새 테스트가 고치기 전 코드에서 모두 실패(리더 없이 바뀐 설정과 hook 파일이 남음, 표시가 바뀌어도 이어 감, 재개가 바뀐 주소에 물음, 처음 값의 파일이 없음)
- 2026-12-29 decision: 처음 값의 파일은 설정·표시와 hook을 둘로 나눔 — 사람의 폴더에 있는 옛 실행기가 새 실행을 재개할 때 잘못 거절하지 않게 함 (by 자율 작업)
- 2026-12-29 확인: 완료 기준 7개 통과. `shared-git-state` 69개 통과. 이 변경의 코드를 불러오는 테스트 파일 47개 통과(`PMX_AUTO_*` 변수는 빼고 돌림). `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음
- 2026-12-29 확인 못 함: Linux에서 새 테스트(macOS에서만 돌림, CI가 Linux에서 돌림)
- 2026-12-29 확인 못 함: 실제 GitHub 주소와 키체인 로그인으로 재개하는 것(이 컴퓨터의 bare 저장소와 가짜 `gh`로만 확인)
- 2026-12-29 확인 못 함: 실제 husky, lefthook, git-lfs의 설치와 실제 밤샘 실행(가짜 설치 스크립트와 가짜 `claude`로만 확인)
- 2026-12-29 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-29 self-correct: nothing due
- 2026-12-29 fix: 1회차 검토의 지적 11개를 모두 고침. 지적마다 고치기 전 코드에서 실패하는 테스트를 먼저 더함
- 2026-12-29 decision: `shared-git-state.test.mjs`의 "others-at-work: what another leader changes…"는 다시 실행기의 실제 단계로 돎 — 표시가 남으면 이제 실행이 멈추므로, 그 표시는 단계가 도는 동안만 두고 끝날 때 치움. 확인(assert)은 그대로임 (by 자율 작업)
- 2026-12-29 decision: 재개를 거절하는 설정은 이름의 목록으로 둠 — 저장소의 설정이 무엇이든 거절하면 편집기나 도구가 바꾼 것으로도 이어 가지 못함. 빠진 이름은 보고서가 알림 (by 자율 작업)
- 2026-12-29 decision: 작업을 시작했는데 봉인 파일이 하나도 없는 실행은 origin에 묻기 전에 거절함 — 이어 갈 상태가 없어 물어도 결과가 같음. 시작한 작업이 없으면 전처럼 이어 감(T-053의 완료 기준) (by 자율 작업)
- 2026-12-29 decision: 쓰기가 막힌 폴더가 `.git/hooks`에 생겼으면 열고 치움 — 이유만 적으면 밤이 거기서 끝남 (by 자율 작업)
- 2026-12-29 확인: 고친 뒤 완료 기준 7개 통과. 테스트 파일 20개(재개, 되돌리기, 함께 만들기, 이른 머지, 로그인 없는 git, 글, 문서) 통과(`PMX_AUTO_*` 변수는 빼고 돌림). `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음
