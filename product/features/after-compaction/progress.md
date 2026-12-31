# after-compaction 진행 기록

T-265: 대화가 압축돼도 절차를 잃지 않게 함.

- 2026-12-31 task: T-265 (feature)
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
- 2026-12-31 구현 → 기준 4개 통과 (human interventions: 0, none)
- 2026-12-31 테스트 고침: 시험용 프로젝트에 단계 스킬 파일을 만들어 둠. 없는 스킬 파일은 줄에 적지 않게 해서, 파일이 없으면 이름이 나오지 않음. 단언은 그대로임
- 2026-12-31 wiki: docs/wiki/architecture/status-and-resume.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/features/built-features.md
- 2026-12-31 확인 못 함: 실제로 압축된 대화에서 모델이 이 줄을 보고 pmx-run을 다시 부르는지, 다시 부르면 전문이 오는지. 자율 작업 안에서는 실제 `claude`를 띄울 수 없어 hook의 출력만 봄
- 2026-12-31 확인 못 함: 다시 붙는 스킬이 앞 5,000토큰까지라는 것. 공식 문서를 요약으로 읽었고, 이 컴퓨터의 기록에는 전문이 남아 있음
- 2026-12-31 확인 못 함: 중국어 글의 원어민 확인, Codex에서 압축 뒤 hook이 `source: compact`를 받는지
- 2026-12-31 남긴 것: 매 입력의 단계 줄(`stage-line.mjs`)은 리더에게도 코드 검토와 판정 단계를 말함. 전부터 있던 것이고, 리더는 첫 글의 규칙을 따름. 문서 목록 hook의 글은 1만 자를 넘어 뒷부분이 모델에게 보이지 않음
- 2026-12-31 테스트 고침: 단계마다 만든 시험용 프로젝트가 정말 그 단계인지 사람의 세션으로 먼저 확인함
- 2026-12-31 번호: 같은 실행의 다른 작업이 T-264를 먼저 써서 T-265로 바꿈
- 2026-12-31 self-correct: nothing due
- 2026-12-31 tests: 완료 기준 4개(테스트 13개), hook·단계 계산·리더의 글·보호 파일·Codex와 관련된 테스트 파일 48개, check:docs·check:config·check:skills 통과. 전체 테스트는 CI가 돌림
- 2026-12-31 본 것: 이 작업의 리더 대화가 실제로 압축됐을 때 줄이 왔고, 리더가 pmx-run을 Skill 도구로 다시 불러 전문을 받음. 한 번뿐이라 늘 그런지와 사람의 세션은 확인 못 함
