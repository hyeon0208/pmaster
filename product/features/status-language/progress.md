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
- 2026-12-17 red: 819da89 `test: status-language acceptance criteria` — 7개 기준 모두 구현 없이 실패(한국어 글이 나옴, 接着做를 못 알아들음)
- 2026-12-17 구현: status.mjs에 `TEXT = { ko, en, zh }` 표, 칸 너비는 언어마다(ko는 10 그대로), isResume에 중국어 말(입력 전체 일치, 끝 。！？ 허용). 기존 resume-and-list 테스트 fixture 3곳에 `docsLanguage: "ko"` 추가(단언 그대로)
- 2026-12-17 docs: docs/topics/status-and-resume.md(글의 언어, 중국어 이어 하기 말, 알려진 한계를 T-028로), README·how-it-works 3개 언어의 이어 하기 말
- 2026-12-17 decision: /pmx-auto hook·보고서의 한국어 글은 TASKS.md T-028 — 이 작업 목표에 필요 없음 (by 자율 작업)
- 2026-12-17 verify: VERIFIED (base origin/main, 4 checks, 73 acceptance items, 7 red, tests 580 -> 587, 증거 .pmaster/evidence/status-language/20261216-190826-348-4ad4)
- 2026-12-17 review: pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-17 self-correct: 이 작업은 실패 기록 없음(첫 verify가 VERIFIED). due 묶음 23개는 모두 이전 작업의 것(뒤처진 로컬 base의 red "already passed"는 T-014, PMX_AUTO_* 물려받음은 T-011이 원인을 고침, adopt-root-package·review-unify/auto-range는 이 작업과 무관)이라 그대로 둠
- 2026-12-17 decision: 중국어 이어 하기 말은 끝의 `。！？`도 떼고 본다 — `接着做。`처럼 치는 경우 (by 자율 작업)
- 2026-12-17 decision: 글 표는 status.mjs 안 `TEXT = { ko, en, zh }`, 설정은 status.mjs의 config()로 읽음 — protected-ask와 같은 꼴, 새 import 없음 (by 자율 작업)
- 2026-12-17 decision: 목록 칸 너비는 언어마다 가장 긴 칸 이름 + 1(ko는 10 그대로) — 영어 `In progress`가 10자를 넘음 (by 자율 작업)
- 2026-12-17 decision: 영어 목록의 다음 작업 칸은 `Up next` — 진행 중 안의 `Next:` 줄과 겹치지 않게(zh는 待办) (by 자율 작업)
- 2026-12-17 docs: docs/configuration.md의 docsLanguage 줄에 `/pmx-status`·세션 요약 글도 고른다고 추가(이 파일은 영어 한 벌), status.mjs의 낡은 주석 고침
- 2026-12-17 verify: 마지막 커밋한 트리에서 `scripts/verify` → VERIFIED (4 checks, 73 items, 7 red, tests 580 -> 587, 증거 .pmaster/evidence/_run/20261216-191339-606-d4df), 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 증거 .pmaster/evidence/_run/20261216-191710-745-550c), `scripts/audit-run` PASS (보호 경로 scripts/lib/status.mjs 바뀜 — 사람 검토 필요)
