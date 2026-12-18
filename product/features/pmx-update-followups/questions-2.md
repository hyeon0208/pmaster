# T-035 계획 검토 뒤 결정 질문

맥락: `intent.md`와 `questions.md`(같은 폴더)의 계획을 검토한 사람이 남긴, 사람이 정할 것 5개. 지금 릴리스는 v1.0.0 하나(서명 없음)이고 pmx-update는 아직 릴리스되지 않았다.

1. 서명 열쇠의 첫 시점: A) 다음 릴리스 전에 사람이 열쇠·예비 열쇠를 등록하도록 TASKS.md에 사람 작업으로 남기고, 코드는 빈 목록으로 합친다(추천. 열쇠는 사람만 만들 수 있음) / B) 빈 목록으로 출시해도 된다고 적는다.
2. CI 비교 방식: A) if·continue-on-error 같은 항목별 규칙 / B) step 이름·action 버전·주석만 빼고, 지금 파일의 머리말(on·permissions)·job 머리·step 본문이 새 파일에 그대로 있지 않으면 WEAKER(추천. `set -o pipefail` 삭제, permissions 확대, action 소유자 교체까지 닫고 코드가 더 작음. 대가: CI 단계를 고친 릴리스마다 --accept-weaker가 필요). 더해진 job·step은 약화가 아님.
3. 옛 planner 부르는 모양: A) 옛 릴리스의 내부 함수 `managed`를 부름 / B) 엔진에 버전 번호가 있는 JSON 출력 명령(`install/update.mjs --dump-plan`)을 두고 v1.0.0 init만 `planFiles` 예외(추천. 내부 함수 모양을 바꿔도 안 깨짐).
4. 업데이트 준비 worktree의 git: A) 막을 명령 목록 / B) 읽기(status·diff·log·show 등)와 add·commit·push·fetch만 허용하고 나머지는 사람에게(추천. rebase·read-tree 같은 빠뜨림이 없음, 그 worktree에만. commit·push는 기존 autoCommit·autoPush 규칙 그대로).
5. 범위: A) 한 작업으로(추천. 사람이 "T-035 진행해"라고 한 줄 전체를 말함) / B) 서명과 guard를 별도 작업으로.
6. 대상 버전의 CHANGELOG 절이 없을 때: A) WEAKER로 막음 / B) `## Unreleased` 절의 WEAKER 줄도 그 릴리스 것으로 읽고, 절이 없으면 알림 한 줄만(추천. 제목을 안 바꾸고 태그해도 줄이 사라지지 않고, 절 없는 작은 릴리스가 늘 경고되지 않음).
