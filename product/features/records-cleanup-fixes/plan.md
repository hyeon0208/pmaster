# records-cleanup-fixes 계획 (자율 작업, T-013)

records-cleanup(T-007) 검토에서 남은 지적 ①~④. 질문과 의견: `questions.md`, `scripts/pmx-auto decide` 결과(사용자·기술·위험 관점 모두 Q1~Q5 A).

## 고른 것과 다른 선택지

| # | 지적 | 고른 것 | 다른 선택지 |
|---|---|---|---|
| ① | 대화 기록을 꾸며 Read를 흉내 냄, 지우면 경고만 | guard가 Claude Code `projects` 폴더(`transcript_path`의 두 단계 위가 `projects`일 때, 그리고 `$CLAUDE_CONFIG_DIR` 또는 `~/.claude`의 `projects`)에서 `memory/` 밖으로의 쓰기·복사·옮기기·지우기를 막음. 읽기는 열어 둠. 스크립트 쓰기(`node -e`)는 못 막는 한계를 ADR 0003에 적음 | B 한계만 문서에 적기 |
| ② | 횟수가 증거 보관 개수에 기댐 | result.json에 `streak`(서명별 연속 횟수, 통과 항목 최고값)을 적고, 다음 실행의 횟수 = max(지금처럼 남은 실행을 거슬러 센 값, 가장 최근 실행의 streak + 1). 위조·옛 결과로 횟수가 거슬러 센 값 아래로 내려가지 않고, 동시 실행(서로의 결과를 못 본 두 실행)도 거슬러 센 값으로 지금처럼 셈. 보관 개수 max(5, maxSameFailure)는 승인된 기준 문구라 그대로 | B 그대로 |
| ③ | 큰 대화 기록을 통째로 읽음(420MB에 1.1초, 1.8GB) | 그 에이전트의 마지막 `compact_boundary`를 뒤에서부터 찾아 그 뒤만 읽고(앞은 어차피 잊음), 4MB 조각으로 흘려 읽고, 완성된 줄 묶음에 찾는 문서 이름·`compact_boundary`·기다리는 Read id가 없으면 줄로 나누지 않고 건너뜀. 새 상태 파일 없음 | B 크기·mtime 캐시(상태 파일이 다시 생김), C 그대로 |
| ④ | 횟수 기록을 `.pmaster/state/runs/`로 옮기는 다른 설계 | 이번에는 하지 않음(사람이 2026-12-16 T-012에서 받아들인 근거를 다시 바꾸지 않음). TASKS.md에 사람 확인 항목으로 남김 | 이번에 옮김 |
| ⑤ | ADR 0003·0004 Status가 "사람 확인 대기"로 남음 | "accepted — 사람 확인 2026-12-16(T-012)"으로 고침 | 그대로 |

## 구현 순서

1. `scripts/lib/guard.mjs`: 대화 기록 위치 판단(`claudeProjects`·`inTranscripts`)을 `isProtected`와 `holdsProtected`에 더함, `contextFor`가 `transcript_path`를 넘김.
2. `scripts/lib/verify/evidence.mjs`: `streakOf(prior, current)`. `main.mjs`: 첫 result.json 쓰기 전에 `result.streak`, 횟수는 그 값.
3. `scripts/lib/docs-guard.mjs`: 조각 읽기(`CHUNK`), 줄 처리 본문은 그대로.
4. 문서: ADR 0003·0004 Status와 결과, `docs/documents*.md` 증거 줄의 `streak`(대화 기록은 pmaster 파일이 아니라 가이드에 줄을 두지 않음), AGENTS.md 문서 guard 줄, 자율 작업 주제 문서의 리더에게도 막히는 목록.
