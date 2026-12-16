---
description: Read when you wonder why the docs guard reads the Claude Code transcript instead of keeping its own read records, or when Claude Code's transcript format changes.
---
# 0003 문서를 읽었는지는 세션 대화 기록으로 판단한다

- 날짜: 2026-12-15
- Status: accepted — 사람 확인 2026-12-16(TASKS.md T-012, `product/features/records-cleanup/intent.md` 변경 이력). 결정 1(대화 기록)은 2026-12-14에, 기록을 못 읽거나 형식을 알아볼 수 없을 때 막지 않는 부분(자율 작업이 정함)은 2026-12-16에 사람이 받아들임
- 기능: `product/features/records-cleanup/` (intent 되돌리기 어려운 결정 1, 사용자 확인 2026-12-14)

## 맥락

문서 guard는 Read마다 `.pmaster/state/docs-read/<세션>/…`에 기록 파일을 남겨 "이 세션이 이 문서를 다 읽었나"를 판단했다. 파일이 끝없이 늘고, 대화 요약 뒤에는 SessionStart hook이 지워야 했다. Claude Code는 hook 입력에 그 세션의 대화 기록 경로(`transcript_path`)를 주고, 대화 기록에는 Read 결과(경로, 내용, 시작 줄, 줄 수, 전체 줄 수)와 대화 요약 표시(`compact_boundary`)가 남는다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 대화 기록에서 판단 | 상태 파일이 없다. 대화 요약 뒤 다시 읽기가 기록 그대로 따라온다 | Claude Code의 기록 형식이 바뀌면 고쳐야 한다. 큰 대화 기록을 hook마다 읽는다 |
| 지금처럼 파일 | 형식에 기대지 않는다 | 파일이 쌓이고 동시 쓰기를 따로 다뤄야 한다 |

## 결정

- PreToolUse에서 필요한 문서가 있을 때만 대화 기록을 읽는다. 마지막 `compact_boundary` 뒤의 Read 결과 줄을 제자리에 모아, 지금 파일과 모든 줄이 같으면 읽은 것이다. 줄 수가 다르거나 아는 줄이 다르면 "읽은 뒤 바뀜", 빈 줄이 있으면 "일부만 읽음"이다.
- 에이전트 자신의 Write(전체 내용)와 Edit(아는 전체 내용에 바꾼 문자열을 적용)는 아는 내용이다. 일부만 읽은 문서를 Edit하면 읽지 않은 것으로 돌린다.
- 하위 에이전트는 `<세션>/subagents/agent-<id>.jsonl`(없으면 세션 기록 중 그 에이전트 줄)만 본다.
- 대화 기록을 찾거나 읽지 못하면 막지 않고 경고한다(hook 오류는 작업을 막지 않는다는 기존 규칙, 하위 에이전트가 영영 막히지 않게). Read를 부른 흔적은 있는데 그 결과를 알아볼 수 없을 때(기록 형식이 바뀐 경우)도 같다: 다시 읽어도 풀리지 않으므로 막지 않고 경고한다. 경고는 hook의 additionalContext로 에이전트에게 보인다(통과한 호출의 stderr는 보이지 않음). 이 '막지 않음'은 자율 작업이 정했고 사람이 2026-12-16에 받아들였다.
- progress.md는 덧붙이기만 하는 기록이라, 일부만 읽은 뒤 자기 Edit로 덧붙여도 읽은 것으로 남는다. MultiEdit는 Edit를 차례로 적용한 것으로 본다.
- 옛 `.pmaster/state/docs-read/`는 세션 시작 때 지운다.

## 이유

intent의 사람 결정(대화 기록으로 판단)을 따른다. 문서 guard는 안내 장치이고 보안 경계가 아니라서, 기록을 못 읽을 때 막지 않는 쪽이 작업을 멈추지 않는다.

## 결과

- Claude Code가 `toolUseResult.file`, `filePath`·`content`(Write), `oldString`·`newString`(Edit), `compact_boundary`, 하위 에이전트 기록 위치를 바꾸면 `scripts/lib/docs-guard.mjs`를 고친다. `scripts/test/records-cleanup.test.mjs`의 `docs-read-transcript`가 이 형식을 고정한다.
- 대화 기록이 아주 커지면 hook이 느려질 수 있다(필요한 문서 이름이 든 줄만 해석한다). 2026-12-17(T-013, `product/features/records-cleanup-fixes/`, 자율 작업이 정함, 사람 검토 전): 통째로 읽지 않고 마지막 `compact_boundary` 뒤부터 4MB 조각으로 읽고, 찾는 낱말이 없는 조각은 줄로 나누지 않는다. 판단은 같고 메모리는 조각 크기로 묶인다. 한 번도 요약되지 않은 400MB 대화 기록은 여전히 한 번에 약 1.2초가 든다.
- 대화 기록은 Claude Code 폴더(`~/.claude/projects`)에 있어 프로젝트 보호 경로 밖이다. 2026-12-17(T-013, 자율 작업이 정함, 사람 검토 전)부터 guard가 에이전트의 대화 기록 쓰기·복사·옮기기·지우기를 막는다(각 프로젝트의 `memory/`와 읽기는 연다). `node -e`처럼 스스로 파일을 쓰는 스크립트는 막지 못하므로(다른 guard 규칙과 같은 첫 번째 층) 대화 기록에 Read 결과를 꾸며 넣는 것을 완전히 막지는 못한다. 문서 guard는 안내 장치라 이 한계를 받아들인다.
