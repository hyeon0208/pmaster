# fitted-guides 진행 기록

T-063: 전문가 가이드의 서비스 맞춤 부분.

- 2026-12-22 task: T-063
- 2026-12-22 인터뷰 생략: 누가·왜·성공 기준을 T-062에서 사용자가 정함("서비스가 확정되면 거기에 맞게 각 전문가 지침이 세팅")
- 2026-12-22 reviewers: 1-5 (by AI, workflow.config.json 기본값)
- 2026-12-22 decision: AI가 읽는 문서는 영어로만을 pmaster 전체 규칙으로 하고 참고 문서 번역본을 없앰, 별도 작업 T-071 (by hyeonjun)
- 2026-12-22 review: plan 2 reviewers, 14 findings (12 fixed)
- 2026-12-22 decision: 맞춤 지침은 docsLanguage로 씀. 사람이 보고 잘못됐는지 판단할 수 있어야 함 (by hyeonjun)
- 2026-12-22 approved: intent and acceptance (4 items) by hyeonjun
- 2026-12-22 approval: T-063 기획과 완료 조건 4개, 언어를 docsLanguage로 바꾸는 조건 ("좋은데 지침은 선택한 언어에 맞춰서")
- 2026-12-22 approval: 맞춤 파일의 위치 product/experts/ (되돌리기 어려운 결정)
- 2026-12-22 red: 테스트 4개 모두 실패 확인(스킬, 연결, 읽기, 검사가 아직 없음)
- 2026-12-22 확인: 한국어 예시 프로젝트(피아노 학원 예약)에서 pmx-fit을 실행함. 승인자는 만든 AI가 대신함. 처음: 5명 문장 제안, 질문 2개, 승인 전 product/experts/ 없음. backend와 qa만 승인하니 두 파일만 생김. 온라인 결제 추가 뒤: 2개 수정, 2개 새로 제안(이전, 이후, 이유), 쓰지 않고 기다림. 거절과 자율 작업은 실행해 보지 않음
- 2026-12-22 review: code 5 reviewers, 16 findings (15 fixed)
- 2026-12-22 decision: intent 무엇 1, 2의 문구를 리뷰에 따라 넓힘(새로 필요해진 전문가도 제안, "나중에"는 정책 변경 때 다시) — PR에서 사람에게 알림
- 2026-12-22 tests: 관련 테스트 167개 통과, check:docs 통과. 전체 scripts/verify는 CI에서
- 2026-12-22 self-correct: nothing due
- 2026-12-22 re-review: CLEAR (content:e19ad630d957)
