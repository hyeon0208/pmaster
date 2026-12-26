# land-in-progress-message 진행 기록

T-182: land가 진행 중인 작업 자신의 커밋 메시지를 씀.

- 2026-12-27 task: T-182
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: small — `scripts/lib/land.mjs`의 메시지를 찾는 함수 하나만 바뀜. 보호 파일이지만 land의 검사와 판정은 그대로임 (by 자율 작업)
- 2026-12-27 decision: 이미 찾은 진행 중인 작업의 줄에서 `commit:`을 읽음 — 끝난 작업의 메시지를 읽는 방법과 같고, 번호를 글자로 다시 찾지 않아도 됨 (by 자율 작업)
- 2026-12-27 decision: 그 줄에 `commit:`이 없으면 찾지 못했다고 함 — 틀린 메시지보다 빈칸이 나음 (by 자율 작업)
- 2026-12-27 approved: acceptance (bug, 2 items) by 자율 작업
