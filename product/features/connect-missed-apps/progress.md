# connect-missed-apps 진행 기록

T-208: 연결할 때 빠지는 앱 고치기. 1회차 검토의 지적.

- 2026-12-27 task: T-208
- 2026-12-27 risky: 연결한 프로젝트에서 도는 검사와 CI의 설치 줄을 정함
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 decision: 완료 기준을 새 폴더에 버그로 적음 — `app-folders-connect`의 기준은 #197로 main에 있고 사람이 승인한 것이라 바꾸지 않음. 1회차 검토의 치명적 지적을 재현하는 항목만 넣음 (by 자율 작업)
- 2026-12-27 decision: 기준과 실패하는 테스트가 고친 커밋보다 앞에 오도록 올리지 않은 커밋 둘을 다시 만듦. 고친 내용은 같음 (by 자율 작업)
- 2026-12-27 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-27 red: 기준과 테스트만 있는 커밋에서 완료 기준의 명령 3개가 모두 실패함
- 2026-12-27 fix: `adoptFiles`가 설치 줄과 Java를 목록과 검사에서 정함. `springApps`가 글자를 먼저 보지 않고 시작하는 모듈과 플러그인을 봄. `unknownFolders`가 다른 앱 안도 보고, `editedNotes`가 목록이 정하지 않은 질문을 보여 줌
- 2026-12-27 확인 못 함: 여러 앱을 설치하는 `pmaster.yml`을 GitHub Actions에서 실제로 돌려 보기. 적힌 줄만 확인함
- 2026-12-27 task: T-218
- 2026-12-27 risky: 연결한 프로젝트에서 도는 검사와 CI의 설치 줄을 정함
- 2026-12-27 reviewers: default (by hyeonjun)
- 2026-12-27 자율 작업의 브랜치에서 커밋 둘(기준과 실패하는 테스트, 고침)을 옮김. main의 실패를 고친 커밋 둘은 #199와 겹쳐 옮기지 않음
- 2026-12-27 T-218 1회차 검토 반영: 치명적 1건과 그 밖 5건을 고침 → `app-connect` 테스트 28개 통과 (human interventions: 0)
- 2026-12-28 T-215가 main에서 다른 작업(#199)에 먼저 쓰여 T-218로 바꿈. 완료 기준 3개는 자율 작업이 승인한 그대로이고 바꾸지 않음
- 2026-12-28 self-correct: nothing due
- 2026-12-28 re-review: CLEAR (content:2c3aef664b49)
