# verify-temp-cleanup 진행 기록

T-070: 검사 명령이 남긴 임시 폴더를 지우는 verify.

- 2026-12-22 task: T-070
- 2026-12-22 reviewers: 1 (by hyeonjun)
- 2026-12-22 approved: acceptance (bug, 2 items) by hyeonjun
- 2026-12-22 approval: "검사 명령마다 전용 임시 폴더를 하나 주고, 끝나면 성공이든 실패든 통째로 지우게" 고치고 PR 2보다 먼저 하겠다는 제안을 보고 받은 답 "수정 진행해"
- 2026-12-22 11:30 same-failure: check root-test-scripts: ✖ temp-removed: each command has its own temp folder, gone after a pass, a failure and a timeout (Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-22 11:30 same-failure: acceptance verify-temp-cleanup/temp-removed: ✖ temp-removed: each command has its own temp folder, gone after a pass, a failure and a timeout (Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-22 11:30 same-failure: acceptance verify-temp-cleanup/verify-leaves-nothing: ✖ verify-leaves-nothing: a whole <path> leaves nothing in the temp folder and touches nothing else there (Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-22 note: 위 same-failure 3건의 전제와 시도 — 새 테스트를 먼저 저장소에 넣고 보호된 `scripts/lib/verify/run.mjs` 패치를 사람이 적용하기를 기다리는 동안, 같은 폴더의 두 세션에서 Stop hook이 verify를 거듭 돌려 셈이 찼다. 코드의 실패가 아니며, 패치를 적용한 뒤 관련 테스트 99개 통과
- 2026-12-22 note: 11:45 전체 verify는 INCONCLUSIVE(root-test-scripts 1200초 초과, claude-timeout-cut flaky). 부하 46에서 verify 여러 개가 겹쳐 돎. 최종 판정은 PR의 CI
- 2026-12-22 review: code 1 reviewers, 7 findings (4 fixed in code, 3 in tests and docs)
- 2026-12-22 12:51 same-failure: check root-test-scripts: ✖ temp-problems: a folder that cannot be removed is named and changes no result (Nms) ×3 (limit 3). Stopped; premises and attempts follow.
- 2026-12-22 12:52 same-failure: check root-test-scripts: ✖ temp-problems: a folder that cannot be removed is named and changes no result (Nms) ×4 (limit 3). Stopped; premises and attempts follow.
- 2026-12-22 note: 12:51·12:52 same-failure의 전제 — 두 번째 패치(검토 수정)를 사람이 적용하기 전의 실행. 그때 완료 기준 188개는 모두 통과. 적용한 뒤 관련 테스트 92개 통과, 실패 0
- 2026-12-22 self-correct: nothing due
- 2026-12-22 re-review: CLEAR (content:f65dbe203e2f)
- 2026-12-22 note: #83과의 충돌(CHANGELOG.md, TASKS.md) 때문에 최신 main에서 새 브랜치로 커밋을 옮김. 코드는 검토한 것과 같음. PR #84 대신 새 PR
- 2026-12-22 re-review: CLEAR (content:25e3ca9361f3)
- 2026-12-22 note: #85가 먼저 머지되어 TASKS.md의 같은 자리가 충돌함. T-070 줄의 위치만 옮겨 풂(CHANGELOG.md도). 코드 변경 없음
