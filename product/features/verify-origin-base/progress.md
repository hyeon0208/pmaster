# verify-origin-base 진행 기록

T-014: verify의 기본 비교 대상이 뒤처진 로컬 main이면 이미 머지된 기준이 새 항목으로 보여 red "already passed"로 거짓 실패.

- 2026-12-17 task: T-014
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람의 말 "검토 1")
- 2026-12-17 원인: `scripts/lib/verify/git.mjs` resolveBase가 로컬 기본 브랜치를 origin/<기본 브랜치>보다 먼저 봄. 로컬 main이 뒤처지면 merge-base가 오래된 커밋이 됨
- 2026-12-17 decision: 로컬 base가 origin/<base>의 조상이고 다른 커밋일 때만 origin 쪽을 쓰고, 앞섬·갈라짐·같음·오류는 로컬 — 작업 줄의 말, 위험 관점(오래된 base는 더 엄격한 쪽), 더 작은 변경 (by 자율 작업)
- 2026-12-17 decision: 같은 규칙을 mergeInto dev의 dev/origin/dev에도 씀 — 같은 원인 같은 증상 (by 자율 작업)
- 2026-12-17 decision: 같은 커밋이면 base 이름은 로컬 그대로 — result.json 기록이 지금과 같음 (by 자율 작업)
- 2026-12-17 approved: acceptance (bug, 3 items) by 자율 작업
