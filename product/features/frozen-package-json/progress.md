# frozen-package-json 진행 기록

T-202: 고정 검사가 `package.json`을 새 파일로 쓰게 하기.

- 2026-12-29 task: T-202
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: 작지 않음 — 고치는 코드는 몇 줄이지만 머지를 정하는 고정 검사의 코드임 (by 자율 작업)
- 2026-12-29 decision: 커밋 안의 보통 파일을 상대 경로로 바로 가리키는 링크는 그 내용으로 검사하고, 다른 링크는 실패로 함 — 커밋에 없는 내용으로 판정하지 않음. 폴더 밖 링크는 의견이 갈려(둘은 읽기, 하나는 실패) 더 안전한 쪽을 고름 (by 자율 작업)
- 2026-12-29 decision: 쓸 수 없는 `package.json`은 검사를 돌리지 않고 `NOT VERIFIED`와 까닭을 돌려줌. JSON 객체가 아닌 글도 같음 — 그 작업만 되돌아가고 실행은 계속됨. 의견 셋 일치 (by 자율 작업)
- 2026-12-29 decision: 고정한 명령이 있는데 `package.json`이 없는 커밋도 실패로 함 — 고정한 명령이 말없이 빠지지 않게 함. 기획 검토와 의견 하나가 말한 것 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 10 findings (8 fixed)
- 2026-12-29 approved: intent and acceptance (2 items) by 자율 작업
- 2026-12-29 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-29 red: 새 테스트 2개가 고치기 전 코드에서 실패함. 링크가 가리키는 파일에 씀, 폴더는 EISDIR 오류로 끝남
- 2026-12-29 fix: `main.mjs`의 `putCommands`가 고정한 명령을 합친 `package.json`을 새 파일로 쓰고, 넣을 수 없으면 `frozenChecks`가 검사를 돌리지 않고 까닭을 돌려줌
- 2026-12-29 verify: 완료 기준의 명령 2개 통과. `auto-guard.test.mjs` 12개와 실행기를 쓰는 테스트 파일 36개(테스트 879개) 모두 통과. `check:docs`·`check:config` 통과. `check:skills`는 이 컴퓨터에 깔린 플러그인 스킬이 겹친다고 실패하며 이 변경과 상관없음. `scripts/verify`와 전체 테스트는 돌리지 않음, PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-29 확인 못 함: 실제 밤샘 실행의 고정 검사 (임시 저장소와 가짜 검사 스크립트로만 확인)
- 2026-12-29 확인 못 함: Windows에서의 링크 동작 (macOS에서만 돌림)
- 2026-12-29 self-correct: nothing due
- 2026-12-29 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-29 fix: 1회차 검토의 지적. 고정한 명령과 이미 같아도 링크는 새 파일로 바꿈(테스트를 먼저 더해 실패를 봄). npm을 일부러 걷어내는 작업의 리더에게는 파일을 되살리지 말고 막힘으로 끝내라고 알림
- 2026-12-29 note: 고치지 않고 남김: 사람이 npm을 걷어낸 PR을 실행이 끝나기 전에 머지하면 최종 점검이 `NOT VERIFIED`가 되고 고치는 작업이 생김. 드문 경우이고, 그 리더도 로그에서 같은 안내를 읽음. PR 글에 적음
- 2026-12-29 verify: 완료 기준의 명령 2개, `auto-guard.test.mjs` 12개, `auto-check-logs`·`deps-limit-callers` 32개, `check:docs`·`check:config` 통과. 앞서 돌린 실행기 테스트 파일 가운데 나머지는 이 고침 뒤에 다시 돌리지 않음, PR의 CI가 돌림
