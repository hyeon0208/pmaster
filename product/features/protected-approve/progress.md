# protected-approve progress

- 2026-12-16 task: T-009
- 2026-12-16 인터뷰 생략: intent가 사람 승인(2026-12-15)을 받았고 목표·성공 기준·대상이 정해져 있음 (by 자율 작업)
- 2026-12-16 reviewers: 1-5 (by 자율 작업, 사람이 정한 값이 없어 설정 기본값)
- 2026-12-16 decision: [적용] 답은 이미 걸린 PostToolUse(AskUserQuestion) hook `scripts/lib/auto/hook.mjs`가 질문 머리 `안전장치 변경`을 보고 `scripts/lib/approve.mjs`로 넘겨 받는다 — 이 실행은 `.claude/settings*.json`을 바꿀 수 없고 `/pmx-auto` [시작]이 같은 방식으로 이미 쓰임, 의견자 3명 모두 찬성 (by 자율 작업)
- 2026-12-16 decision: 질문에 패치 경로와 sha256 앞 16자를 적고, [적용]이면 hook이 해시가 맞을 때만 내용을 `.pmaster/state/approved/<sha256>.patch`로 복사해 그 복사본만 `git apply`하게 한다 — 원래 파일을 적용 때 비교하면 확인과 적용 사이에 바꿀 틈이 남음(의견자 3명 모두) (by 자율 작업)
- 2026-12-16 decision: guard는 명령 전체가 정확히 `git apply .pmaster/state/approved/<sha256>.patch`일 때만(작업 폴더가 프로젝트 맨 위, 같은 세션, 쓰지 않은 기록, 복사본 해시가 이름과 같음, `git apply --check` 통과) 잠금 안에서 기록을 "씀"으로 바꾸고 허락한다. `--check`가 실패하면 기록을 남긴다 — 기술·사용자 의견(낡은 작업 트리로 사람 승인을 버리지 않게), 위험 의견(변수 앞붙임·다른 명령 금지) (by 자율 작업)
- 2026-12-16 decision: [자세히 보기]는 hook이 직접 읽은 stat과 원문(400줄까지)을 돌려주고 같은 질문을 다시 하게 한다. PostToolUse `systemMessage`는 문서에서 확인하지 못해 쓰지 않음 (by 자율 작업)
- 2026-12-16 decision: 이진·링크·권한 바뀜·이름 바꾸기·복사, `..`·`.git/`·`.pmaster/state` 경로, 질문에 안 적힌 파일, 파일 수보다 적은 "하는 일"·"약해지나", 승인 장치 파일을 바꾸며 "승인 방식"이 없음, 사람 창이 아님, 답이 정확히 `적용`이 아님, 질문이 둘 이상이면 기록하지 않음 — 의견자들의 추가 요청 중 싼 것, 거절돼도 `! git apply` 길은 남음 (by 자율 작업)
- 2026-12-16 decision: guard가 Bash로 hook 스크립트(auto/hook.mjs, approve.mjs)를 실행하는 것을 막는다. 대화 기록의 tool_use_id 확인, `~/.claude/projects` 쓰기 막기, 세션당 승인 하나, verify의 "적용함" 표시는 TASKS.md로 미룸 — 의견자 셋의 추가안 중 비싼 것 (by 자율 작업)
- 2026-12-16 decision: intent 성공 기준 4(사람의 `! git apply`)는 hook을 거치지 않는 길이라 그대로이고, 5(기존 테스트 통과)는 verify의 검사가 이미 봄 — 기준 항목으로 넣지 않음(새 항목은 지금 실패해야 함) (by 자율 작업)
- 2026-12-16 approved: intent and acceptance (9 items) by 자율 작업
- 2026-12-16 기준·실패 테스트 커밋(8b93ccb): 새 기준 9개 모두 실패 확인 (human interventions: 0, none)
- 2026-12-16 `scripts/lib/approve.mjs`(답 확인·복사·기록, guard용 approvedApply), `auto/hook.mjs`에서 넘김, guard의 승인 명령 허락과 hook 스크립트 실행 금지, pmx-correct "Approval window" 절, AGENTS.md·README·how-it-works 3개 언어·configuration·documents 3개 언어, 주제 문서 `docs/topics/protected-approval.md`, `docs/adr/0007`(옛 `docs/project/adr/0002` 대체) → 테스트 9개 중 8개 통과: bound-to-shown의 `--directory=scripts`·`-p0`는 보호되지 않는 경로를 쓰므로 guard가 허락하는 것이 맞음 — 테스트의 형태를 `--index`·`--directory=.claude`로 바꿈(기준 문구·verify 명령은 그대로) → 9개 통과 (human interventions: 0, none)
- 2026-12-16 scripts/verify --base origin/main NOT VERIFIED: AGENTS.md에 한글 단추 이름([적용])을 넣어 새 프로젝트의 AGENTS.md 영어 검사가 실패 → 영어로 고침 → VERIFIED (tests 531 -> 540, 증거 .pmaster/evidence/protected-approve). audit-run PASS(보호 경로 변경은 정보로만). 리더 세션의 `PMX_AUTO_*` 변수는 T-011 때문에 빼고 돌림 (human interventions: 0, none)
- 2026-12-16 확인 못 함: 실제 Claude Code 창에서 AskUserQuestion [적용]·[자세히 보기]·[거절]의 왕복(hook이 답을 받는지, 사람에게 보이는 모습)은 hook 입력·출력 단위 테스트로만 확인했다. 같은 `tool_response.answers`를 `/pmx-auto` [시작]이 이미 쓴다. 사람이 T-018로 시험해야 한다. `node -e`로 hook 모듈을 불러 꾸민 답을 넣는 것은 guard 첫 층의 알려진 한계로 막지 못한다 (by 자율 작업)
- 2026-12-16 decision: 의견자 추가안 중 대화 기록 tool_use_id 확인, `~/.claude/projects` 쓰기 막기, 세션당 승인 하나, verify의 "applied" 표시, AskUserQuestion PreToolUse hook은 TASKS.md T-019로 — 이번 범위에서 비용이 크거나 settings 변경이 필요 (by 자율 작업)
- 2026-12-16 decision: 주제 문서 `docs/topics/protected-approval.md`는 pmaster에만 둔다(`PMASTER_ONLY`) — 결정 기록(복사되지 않음)을 가리키고 한국어라, 다른 주제 문서와 같은 처리 (by 자율 작업)
