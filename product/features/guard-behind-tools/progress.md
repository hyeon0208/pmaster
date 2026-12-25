# guard-behind-tools 진행 기록

T-118: timeout·xargs 뒤도 guard가 읽기.

- 2026-12-26 task: T-118
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: 작지 않음 — 고치는 파일은 하나지만 명령을 막는 guard임
- 2026-12-26 확인: 저장소 밖의 시험용 사본으로 실제 명령 67,963개와, 도구를 겹친 무작위 글 1,200개(bash·zsh, 가짜 git)를 견줌. 결과는 intent의 "무엇이 잘못됐나"와 "잘못 막을 위험"
- 2026-12-26 decision: guard가 모르는 이름에 쓰는 명령(`git ls-files | xargs sed -i`)은 통과시키고, 이름을 몰라 지금 막는 규칙은 똑같이 막음 — 독립 의견 셋이 모두 a. `"$f"`와 규칙이 같아야 함 (by 자율 작업)
- 2026-12-26 decision: 작업 줄의 도구와 `gtimeout`, `setsid`까지만 읽음 — 독립 의견 셋이 모두 a. 나머지는 실제 명령에 거의 없고 새 작업으로 남김 (by 자율 작업)
- 2026-12-26 decision: 도구를 열 겹 넘게 겹치면 막음 — 독립 의견 셋이 모두 a. `find`의 곱한 수 1,000 한도는 의견대로 다시 재어 보고 없앰: 시작 폴더 하나로 판정해 시간이 곱으로 늘지 않음 (by 자율 작업)
- 2026-12-26 decision: `find -exec rm`은 `find -delete`처럼 임시 폴더 밖이면 막음 — 위험 의견. 커밋하지 않은 파일은 되돌릴 길이 없고, 실제 명령에서 새로 막힌 것이 없음 (by 자율 작업)
- 2026-12-26 review: plan 1 reviewers, 9 findings (6 fixed)
- 2026-12-26 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-26 red: 세 항목의 verify가 모두 실패하는 것을 보고 기준과 시험을 커밋함
