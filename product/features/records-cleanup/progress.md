# records-cleanup progress

- 2026-12-15 인터뷰 생략: intent가 사람 승인(2026-12-14)을 받았고 목표·성공 기준이 정해져 있음 (by 자율 작업)
- 2026-12-15 reviewers: 1-5 (by 자율 작업, 사람이 정한 값이 없어 설정 기본값)
- 2026-12-15 decision: 같은 실패 연속 횟수는 실수 기록이 아니라 verify가 실행마다 남기는 증거 `result.json`에서 거슬러 센다(intent 되돌리기 어려운 결정 2와 다름) — 실수 기록은 red 단계·작업 없음·판정자·CI에서 줄을 쓰지 않아 성공 기준 2(기존 테스트: red 단계 0줄, 작업 없이도 STOP)와 3(동시 실행)을 지킬 수 없음. 의견자 3명 모두 찬성 (by 자율 작업)
- 2026-12-15 decision: 횟수 근거가 보호된 `.pmaster/state/`에서 나오므로 guard가 증거의 `result.json` 쓰기와 그것을 담은 폴더 삭제를 막는다. 화면 사진 등 drive 폴더 쓰기는 그대로 둔다 — 위험 관점 의견(`rm -rf .pmaster/evidence`로 STOP을 피하지 못하게) (by 자율 작업)
- 2026-12-15 decision: 대화 기록을 찾지 못하면 막지 않고 경고, 일부만 읽은 문서를 Edit하면 읽지 않은 것으로 돌린다 — 막으면 하위 에이전트가 영영 진행하지 못하고, 엄격한 쪽이 단순함 (by 자율 작업)
- 2026-12-15 decision: 실수 기록은 `resolved`·`already-enforced`이고 `resolvedAt`이 90일 지난 줄만 쓸 때마다 같은 잠금 안에서 정리, 날짜가 없으면 남긴다 — intent의 "해결된 줄"과 같은 범위, `task-only`는 반복 실수를 찾는 근거 (by 자율 작업)
- 2026-12-15 decision: `check:docs`가 scripts 코드에 글자 그대로 적힌 `.pmaster/…` 파일 이름이 가이드에 있는지 본다, 가이드는 새 프로젝트에 how-it-works처럼 복사 — 가이드가 낡지 않게, how-it-works 연결이 깨지지 않게 (by 자율 작업)
- 2026-12-15 decision: 증거 실행 폴더 이름을 `YYYYMMDD-HHMMSS-mmm-<임의 4자>`로, 겹치면 다시 만든다 — 같은 초에 두 verify가 같은 폴더에 섞이지 않게(성공 기준 3) (by 자율 작업)
- 2026-12-15 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-15 기준·실패 테스트 커밋(4609b2d): 새 기준 8개 모두 실패 확인 (human interventions: 0, none)
- 2026-12-15 상태 파일 쓰기 도구·증거 정리와 횟수·red.json 합치기·실수 기록 90일·대화 기록 문서 guard·guard 증거 보호·문서 가이드 구현, 기존 docs-guard 테스트는 입력만 대화 기록으로 바꾸고(단언 그대로) verify 테스트의 attempts.json 단언은 "파일 없음 + VERIFIED 뒤 STOP 없음"으로 바꿈 → scripts/verify NOT VERIFIED(root-test-scripts의 stop-hook 테스트, acceptance auto-guard/still-blocked) (human interventions: 0, none)
- 2026-12-15 전제 확인: 위 실패는 리더 세션의 `PMX_AUTO_RUN`·`PMX_AUTO_ROLE`·`PMX_AUTO_RUNNER`가 테스트에 새어 든 것(T-011, 이 변경과 무관, T-006과 같음). 그 변수 없이 scripts/verify → VERIFIED (tests 497 -> 505, 증거 .pmaster/evidence/records-cleanup/20261215-141352-135-ebf7) (human interventions: 0, none)
- 2026-12-15 decision: 기준 evidence-pruned의 "10분 안에 바뀐 폴더는 남김"을 result.json이 없는 폴더로 좁힘(verify 명령은 그대로) — 끝난 실행까지 10분 동안 남기면 연달아 돌린 verify의 증거가 정리되지 않음 (by 자율 작업)
- 2026-12-15 decision: 되돌리기 어려운 결정 두 개를 docs/adr/0003(대화 기록), 0004(증거에서 셈)로 남김 (by 자율 작업)
- 2026-12-15 확인 못 함: 실제 Claude Code 세션의 하위 에이전트 hook 입력에 agent_transcript_path가 오는지, 하위 에이전트 기록이 `<세션>/subagents/agent-<id>.jsonl`에 생기기 전 hook이 도는 경우는 단위 테스트(가짜 대화 기록)로만 확인했다. 이 세션의 실제 대화 기록으로 새 문서 guard를 직접 돌려 보았다: `docs/topics/autonomous-work.md`를 읽기 전 `scripts/lib/auto/main.mjs` 고치기는 막힘, Read 뒤와 자기 Edit 뒤에는 통과, 밖에서 그 문서에 한 줄을 붙이면 "changed since you read it"으로 막힘. 같은 응답에서 Read와 Edit를 함께 보내면 Edit의 hook이 Read 결과가 기록에 쓰이기 전에 돌아 막힐 수 있다(다시 보내면 통과, 예전 방식도 같음) (by 자율 작업)
- 2026-12-15 self-correct: 기한이 된 2개(check root-test-scripts T-006·T-007·T-008, acceptance auto-guard/still-blocked T-006·T-007)는 모두 리더 세션의 `PMX_AUTO_*` 변수가 테스트에 새는 것으로, TASKS.md Planned의 T-011이 그 고침이라 여기서 pmx-correct를 돌리지 않음(작업 범위 밖, T-011과 겹침) (by 자율 작업)
- 2026-12-15 독립 검토(advisor) 반영: 증거 정리가 result.json 없는 폴더(drive 등)까지 "최근 5개"에 세어 실행 기록을 밀어내 STOP을 피할 수 있던 것을 실행과 그 밖의 폴더를 따로 세게 고침(회귀 테스트: 옛 코드에서 실패, 고친 코드에서 통과), 문서 가이드 누락 검사를 `<!-- pmaster:documents -->` 표시가 있는 가이드에만 적용(프로젝트 자신의 같은 이름 파일은 검사 안 함), 자율 작업 주제 문서의 "리더에게도 막히는 것"에 증거 result.json 추가, intent 변경 이력에 결정 2 변경 기록 (by 자율 작업)
