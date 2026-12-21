# exact-base-ref 진행 기록

T-037: 자율 작업과 리뷰가 기준 브랜치를 정확한 이름으로 읽기.

- 2026-12-22 task: T-037
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 인터뷰 생략: 목표와 고칠 곳이 TASKS.md T-037과 시작 화면의 이유에 적혀 있음
- 2026-12-22 review: plan 1 reviewers, 7 findings (6 fixed)
- 2026-12-22 decision: 로컬 초안의 막힘 항목 둘은 빼고 기준 항목은 새로 씀 — T-047에서 이미 끝났고, 초안에 다음 작업 폴더·최종 검사·judge가 없었음 (by 자율 작업)
- 2026-12-22 decision: 실행기는 회차마다 main을 커밋으로 한 번 바꿔 검사·검토에 씀 — 검사 중 도는 리더의 코드가 ref를 옮겨도 범위가 줄지 않음 (by 자율 작업)
- 2026-12-22 decision: `--base` 이름은 브랜치 먼저, `main`·`dev` 브랜치가 없으면 태그로 넘어가지 않고 오류 — 의견 셋 일치, 오류는 둘 (by 자율 작업)
- 2026-12-22 decision: judge는 기준과 판정할 브랜치를 처음에 커밋으로 바꿔 모든 명령에 씀 — 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 실행기의 fetch도 refs/heads/main으로 — 원격에 main 태그가 있으면 추적 ref가 옛것으로 남음을 확인 (by 자율 작업)
- 2026-12-22 decision: pmx-session open은 로컬이 뒤면 origin 쪽에서 추적 없이 시작 — 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: git replace와 CI 요약 단계는 다른 작업으로 — 이름 문제가 아니거나 자율 작업이 고칠 수 없는 파일 (by 자율 작업)
- 2026-12-22 approved: acceptance (bug, 8 items) by 자율 작업
- 2026-12-22 red: 여덟 항목의 테스트 10개가 모두 저마다의 단언에서 실패(커밋이 없다고 봄, 다음 작업이 `ambiguous object name`으로 보류, 시작 커밋이 태그의 커밋, verify가 빈 범위로 VERIFIED, judge가 작업자의 도구를 꺼냄 등)
- 2026-12-22 fix: `ORIGIN_MAIN`과 `namedBase`를 verify/git.mjs에 두고 실행기·verify·audit-run이 씀. review·cross-review·pmx-session은 resolveBase, judge.md는 `<base-sha>`. 일부러 망가뜨린 다섯 가지(머지 판정·다음 작업 폴더·검토 diff·검토자 수·fetch의 이름)를 모두 테스트가 잡음
- 2026-12-22 fix: 기존 review 테스트 auto-stage가 안내의 `git diff --merge-base main`을 못 박고 있어, 이름(`against main`)과 main의 커밋을 함께 보는 단언으로 바꿈 — 안내의 명령이 커밋을 쓰기로 한 결정 때문
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-22 확인 못 함: 실제 밤샘 실행에서의 동작(이번 실행은 시작 때 고정한 옛 실행기가 판정함). 가짜 gh·claude로만 확인
- 2026-12-22 확인 못 함: 판정 AI가 judge.md의 새 순서를 실제로 따르는지(적힌 명령만 테스트가 돌림)
- 2026-12-22 확인 못 함: 새 테스트가 Linux CI에서 통과하는지(이 컴퓨터는 macOS, GITHUB_BASE_REF=main으로는 통과)
- 2026-12-22 self-correct: nothing due
- 2026-12-22 verify: f732885에서 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 162 acceptance items, red 8개 통과, tests 720 -> 732, 증거 .pmaster/evidence/_run/20261221-191319-259-4a4e), `scripts/audit-run . --base origin/main` → PASS (human interventions: 0, none). 그 뒤 이 줄만 더함
