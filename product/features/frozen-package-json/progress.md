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
