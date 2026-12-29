# wiki-lint 진행 기록

T-136: 서비스 위키 점검. 서로 다른 내용, 코드보다 낡은 페이지, 끊어진 링크, 없는 주제 찾기.

- 2026-12-30 task: T-136 (feature)
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 risky: 머지를 막는 문서 검사(check:docs)에 조건을 더할 수 있음
- 2026-12-30 decision: 확실히 셀 수 있는 것은 명령(`scripts/lib/wiki-check.mjs`)이, 읽어야 아는 것은 `/pmx-wiki check`에서 AI가 찾음 — 세는 일은 매번 같아야 하고 뜻이 다른지는 읽어야 앎 (by 자율 작업)
- 2026-12-30 decision: 위키 페이지의 끊어진 링크는 `check:docs`가 실패시킴. git이 무시하지 않는 파일을 대소문자까지 맞춰 봄 — 맞고 틀림이 분명하고, 파일을 옮긴 PR에서 바로 드러남 (by 자율 작업)
- 2026-12-30 decision: 여전히 맞는 페이지에는 견준 날짜와 커밋을 한 줄로 적음 — 새 장치 없이 목록에서 빠지고, 확인과 머지 사이의 변경도 놓치지 않음 (by 자율 작업)
- 2026-12-30 decision: 끝난 기능 가운데 이름이 어느 페이지에도 없고 `wiki:` 기록도 없는 것만 알림. 점검은 사람이 말할 때만 하고 아무것도 막지 않음 (by 자율 작업)
- 2026-12-30 review: plan 2 reviewers, 14 findings (12 fixed)
- 2026-12-30 decision: 견준 커밋은 기준 브랜치와 갈라진 커밋을 적음 — squash 머지 뒤에는 작업 브랜치의 커밋이 main에 없음 (by 자율 작업)
- 2026-12-30 decision: 잘린 기록, git 저장소가 아님, 위키가 없음은 2로 끝남 — 보지 못한 것을 문제없음으로 읽지 않게 함 (by 자율 작업)
- 2026-12-30 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-30 기준과 실패하는 테스트 → 여섯 항목 모두 실패 → 검사(`docs-index.mjs`의 `brokenLinks`), 명령(`wiki-check.mjs`), 스킬의 점검 절, 문서 뒤 여섯 항목 모두 통과 (human interventions: 0, none)
- 2026-12-30 일부러 어긋나게 만든 작은 위키(페이지 3개)로 `/pmx-wiki check`의 절차를 새 에이전트가 사람 없는 실행으로 한 번 돌림: 정책과 다른 환불 기간, 코드와 다른 상품 수, 페이지가 없는 쿠폰을 두 쪽의 자리와 함께 찾음. 코드에 주석만 는 배송비 페이지는 맞다고 함. 틀리게 찾은 것 없음, 아무 파일도 쓰지 않음
- 2026-12-30 pmaster의 위키에 돌린 결과: 끊어진 링크 0개, 낡았을 수 있는 페이지 12개(커밋이 가장 많은 것은 `docs/wiki/architecture/pmx-update-safety.md`, 17개), 이름이 나오지 않는 끝난 기능 106개, 페이지가 없는 종류 `screens/`. 고치지 않음: 사람의 승인이 필요하고, 기획서 옮기기(T-143)가 같은 폴더를 고침
- 2026-12-30 self-correct: nothing due
- 2026-12-30 wiki: docs/wiki/architecture/wiki-check.md, docs/wiki/features/built-features.md, docs/adr/0066-wiki-check-counts-and-ai-compares.md
- 2026-12-30 확인 못 함: 실제 Claude Code 창에서 사람이 `/pmx-wiki check`로 점검하고 승인한 뒤 AI가 페이지를 고치는 것까지
- 2026-12-30 확인 못 함: 페이지가 많은 실제 서비스에서 AI가 찾은 서로 다른 내용이 얼마나 맞는지
- 2026-12-30 확인 못 함: `docs/pmaster/`의 영어와 중국어 문장을 원어민이 읽어 보는 것
