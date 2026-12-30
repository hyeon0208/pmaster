# after-compaction 진행 기록

T-264: 대화가 압축돼도 절차를 잃지 않게 함.

- 2026-12-31 task: T-264 (feature)
- 2026-12-31 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-31 risky: 세션 시작의 hook과 자율 작업 리더의 첫 글을 바꿈
- 2026-12-31 본 것: 이 컴퓨터의 대화 기록에서 Skill 도구로 부른 pmx-run은 압축 뒤 `invoked_skills`로 다시 붙고, 파일로 읽은 것은 이름만 남음(`compact_file_reference`). 문서 목록 hook의 글은 19.9KB라 앞 2KB만 모델에게 보이고, 끝에 있는 진행 중 작업 줄은 보이지 않음
- 2026-12-31 decision: 압축 뒤 한 줄은 세션 시작 hook(`skills-hook.mjs`)의 글 맨 앞에 넣음 — 문서 목록 hook의 글은 길어서 잘림 (by 자율 작업)
- 2026-12-31 decision: 리더의 줄에는 실행기의 규칙 가운데 어기면 되돌리기 어려운 것을 한 문장으로 되풀이하고, 첫 글을 파일로 남기지는 않음 — 요약만 남으면 pmx-run의 말에 짐, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 작업이 없는 사람의 대화에는 줄을 내지 않음 — 되살릴 절차가 없음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 다시 읽지 않으면 막는 검사는 두지 않고, 리더의 압축이 15번쯤 쌓이면 대화 기록으로 다시 셈 — 잘못 막으면 밤을 잃음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 review: plan 2 reviewers, 12 findings (11 fixed)
- 2026-12-31 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-31 red: 네 항목(테스트 13개) 모두 실패
