# status-language 진행 기록

T-015: /pmx-status·세션 요약·이어 하기 안내의 사람에게 보이는 글을 `docsLanguage`로.

- 2026-12-17 task: T-015
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람의 말 "검토 1")
- 2026-12-17 작은 기능: status.mjs 한 곳의 글만 바뀌고 새 API·표·라이브러리·되돌리기 어려운 결정 없음
- 2026-12-17 decision: docsLanguage가 없거나 모르는 값이면 영어 — 스키마·docs/configuration.md 기본값 en, protected-ask·docs-index와 같음; 검토자 셋(user·tech·risk) 모두 같은 의견 (by 자율 작업)
- 2026-12-17 decision: 사람에게 보이는 글만 옮기고 모델용 영어 문장은 그대로, 인용하는 단계 이름만 문서 언어(영어 키 옆에) — 모델 동작이 번역에 기대지 않게 (by 자율 작업)
- 2026-12-17 decision: zh 요약은 "接着做"를 보여 주고 isResume에 중국어 말을 입력 전체 일치로 더함, 맨 继续는 받지 않음 — 보여 준 말을 hook이 알아들어야 함 (by 자율 작업)
- 2026-12-17 decision: /pmx-auto hook의 한국어 글은 이 작업에서 빼고 TASKS.md 새 항목으로 — 작업 줄의 파일 범위, 더 작은 변경 (by 자율 작업)
- 2026-12-17 approved: intent and acceptance (7 items) by 자율 작업
