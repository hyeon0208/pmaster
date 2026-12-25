# guard-comment-quotes 진행 기록

T-122: 주석 속 따옴표 뒤도 guard가 읽기.

- 2026-12-26 task: T-122
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: 작지 않음 — 고치는 파일은 하나지만 명령을 막는 guard임
- 2026-12-26 확인: 저장소 밖의 시험용 사본으로 꼴 55개를 bash·zsh(가짜 git)와 견주고, 실제 명령 66,964개와 무작위 글 11,291개로 잼. 결과는 intent의 표와 "잘못 막을 위험"
- 2026-12-26 decision: 앞의 두 읽기는 그대로 두고 주석을 셸처럼 건너뛰는 셋째 읽기를 더함 — 지금 막는 것이 풀리지 않음 (by 자율 작업)
- 2026-12-26 decision: `$( … )`, `<( … )`, `bash -c` 안의 주석과 `$( … )`의 끝 찾기까지 함께 고침 — 원인이 같고 한 읽기로 풀림 (by 자율 작업)
- 2026-12-26 decision: 괄호 바로 뒤의 `#`은 뒤에 빈칸이 있거나 그 괄호가 명령의 시작일 때만 주석으로 봄 — zsh의 파일 이름 무늬와 가르기 위해 (by 자율 작업)
- 2026-12-26 review: plan 1 reviewers, 8 findings (7 fixed)
- 2026-12-26 approved: intent and acceptance (2 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 2 items) by 자율 작업
