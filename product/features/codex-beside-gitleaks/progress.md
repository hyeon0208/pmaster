# codex-beside-gitleaks 진행 기록

T-078: 테스트가 이 컴퓨터의 진짜 codex를 부르지 않게 하기 (자율 작업 FINAL-FIX: 최종 점검의 전체 검사 NOT VERIFIED).

- 2026-12-23 task: T-078
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 size: small — 테스트 파일 하나와 문서, 스크립트는 주석의 작업 번호만 바뀜 (by 자율 작업)
- 2026-12-23 decision: 최종 점검의 실패를 T-078로 봄 — 같은 커밋에서 이 테스트만 실패하는 것을 최종 점검의 검토자가 전체 테스트로, 리더가 따로 돌려 확인함. CI는 codex가 없어 통과 (by 자율 작업)
- 2026-12-23 decision: 스크립트가 아니라 테스트를 고침 — 깔린 codex를 부르는 것은 맞는 동작이고, 테스트의 PATH가 도구의 폴더를 통째로 넣은 것이 원인 (by 자율 작업)
- 2026-12-23 decision: 겹친 T-076 가운데 예정 작업을 T-085로 바꿈 — 머지된 쪽은 커밋과 PR 제목에 번호가 있음 (by 자율 작업)
- 2026-12-23 decision: 겹친 번호를 막는 검사는 T-086으로 남김 — 이 작업의 목표에 없어도 되고 검사를 바꾸는 일이라 따로 정해야 함 (by 자율 작업)
- 2026-12-23 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-23 red: `test: codex-beside-gitleaks acceptance criteria` 커밋에서 "the installed codex was called"로 실패
- 2026-12-23 fix: criterion 3 테스트의 PATH를 node와 gitleaks만 링크한 임시 폴더와 `/usr/bin:/bin`으로 바꿈. 예정 작업 T-076을 T-085로 바꾸고 `prove-deps-limit` 기록 세 곳과 `scripts/lib/prove-check.mjs`의 주석을 고침
- 2026-12-23 verify: codex가 gitleaks와 같은 폴더에 깔린 이 컴퓨터에서 `cross-review.test.mjs` 25개, 관련 테스트 65개(prove-check, entry-points, verify-temp-cleanup, ci-speed, gitleaks-reason) 통과. `npm run check:docs`·`npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI와 자율 작업의 최종 점검이 돌림 (human interventions: 0, none)
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-23 확인 못 함: 최종 점검에서 실제로 실패한 테스트의 이름(로그가 남지 않아 같은 커밋에서 재현한 것에 근거함)
- 2026-12-23 self-correct: nothing due
