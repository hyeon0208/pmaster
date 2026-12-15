# records-cleanup 계획 (자율 작업)

intent: `intent.md`(사람 승인 2026-12-14). 질문과 의견: `questions.md`, `scripts/pmx-auto decide` 결과(사용자·기술·위험 관점 모두 A).

## 고른 것과 다른 선택지

| # | 질문 | 고른 것 | 다른 선택지 |
|---|---|---|---|
| 1 | 같은 실패 연속 횟수의 근거 | 증거 `result.json`(실행마다 따로 쓰는 verify 기록)을 최근 것부터 거슬러 셈. 증거는 최근 max(5, maxSameFailure)개를 남김. 횟수가 보호된 `.pmaster/state/`에서 나오므로 guard가 증거의 `result.json` 쓰기와 그것을 담은 폴더 삭제를 막음 | B 실수 기록에 연속 칸(red 단계·작업 없음에서도 줄을 써야 해 실수 기록의 뜻과 기존 테스트가 바뀜), C 지금처럼 파일 |
| 2-1 | 대화 기록을 못 찾을 때 | 막지 않고 stderr에 경고 | 막기 |
| 2-2 | 일부만 읽은 문서를 Edit하면 | 읽지 않은 것으로 돌림 | 줄 범위 유지 |
| 3 | 실수 기록 정리 | `resolved`·`already-enforced`이고 `resolvedAt`이 90일 지난 줄만, 쓸 때마다 같은 잠금 안에서. `resolvedAt`이 없거나 날짜가 아니면 남김 | `task-only`도 정리 |
| 4 | 가이드 누락 검사 | `check:docs`가 `scripts/` 코드에 글자 그대로 적힌 `.pmaster/…` 파일 이름이 `docs/documents.md`에 있는지 봄(가이드가 없으면 건너뜀) | 검사 없음 |
| 5 | 새 프로젝트 복사 | how-it-works처럼 `docs/documents.md`와 `docsLanguage` 번역본 복사(새 프로젝트만, adopt는 덮어쓰지 않음) | pmaster에만 |
| 6 | 증거 폴더 이름 | `YYYYMMDD-HHMMSS-mmm-<임의 4자>`, recursive 없이 만들어 겹치면 다시 | 잠금으로 한 번에 하나 |

## 구현 순서

1. `scripts/lib/state-file.mjs`: `writeAtomic`(임시 파일 + 이름 바꾸기), `withLock`(mkdir 잠금, 10초 지난 잠금 정리), `updateJson`.
2. `scripts/lib/verify/evidence.mjs`: 실행 폴더 만들기, 이전 실행 읽기, 연속 횟수 계산, 정리(최근 N개 + 마지막 통과, 30일, 지금 실행·10분 안에 바뀐 폴더는 남김).
3. `scripts/lib/verify/main.mjs`: attempts.json 대신 evidence.mjs, 남은 attempts.json 지우기, last-verified.json 원자적 쓰기. `red.mjs`: red.json을 잠금 안에서 바뀐 항목만 합쳐 씀.
4. `scripts/lib/mistakes.mjs`: `update`가 state-file을 쓰고 90일 정리.
5. `scripts/lib/docs-guard.mjs`: 대화 기록으로 판단, SessionStart에서 옛 `docs-read/` 지우기. `stop-hook.mjs`: 원자적 쓰기.
6. `scripts/lib/guard.mjs`: 증거 `result.json` 보호.
7. `docs/documents*.md`, how-it-works 3개 언어 연결, `check-docs` 누락 검사, 설치기 복사, AGENTS.md 표.
