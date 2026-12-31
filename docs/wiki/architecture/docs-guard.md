---
description: 코드를 고치기 전에 문서를 읽게 하는 hook(문서 guard): 무엇을 읽어야 하나, 읽었는지 아는 법, 큰 대화 기록을 읽는 법, 막지 않는 때
paths:
  - scripts/lib/docs-guard.mjs
---
# 문서 guard

AI가 코드를 고치려 할 때, 그 코드에 필요한 문서를 이번 세션에서 다 읽지 않았으면 막고 문서 이름을 알려 준다. 읽었는지는 상태 파일이 아니라 **그 세션의 대화 기록**에서 안다. 왜: [0003](../../adr/0003-docs-read-from-transcript.md), 버린 방법은 [결정](../decisions/update-and-records.md). Codex 세션에서 읽었는지 아는 법은 [Codex로 연 세션](codex-sessions.md)에 있다.

이것은 안내 장치이고 보안 경계가 아니다. 그래서 알 수 없을 때는 막지 않고 경고한다.

## 흐름

```mermaid
flowchart TD
  E["Edit, Write, MultiEdit, NotebookEdit, Bash"] --> N{"바꿀 파일에 필요한 문서가 있나 (requiredDocs)"}
  N -->|없음| OK[통과]
  N -->|있음| T{"hook 입력의 대화 기록을 읽을 수 있나"}
  T -->|아니오| W[통과하고 경고]
  T -->|예| K["마지막 요약 뒤에 AI가 본 줄을 모음 (knownDocs)"]
  K --> C{"본 줄이 지금 파일 전체와 같나"}
  C -->|예| OK
  C -->|아니오| B["막음: 문서 이름과 까닭"]
```

## 읽어야 하는 문서

`docs-index.mjs`의 `requiredDocs`가 정한다. 문서 검사를 켠 프로젝트(`docsOn`)에서만 듣는다.

| 바꾸는 파일 | 먼저 읽을 문서 |
|---|---|
| 위키 페이지나 주제 문서의 `paths`에 맞는 파일 | 그 문서 |
| `docs/`(전문 지침 `docs/experts/`는 빼고), `product/`, `TASKS.md`, `.pmaster/` | 없음. `intent.md`를 쓸 때만 `product/PRODUCT.md` |
| 그 밖의 모든 파일 | 진행 중인 기능의 `intent.md`, `acceptance.json`, `progress.md` |
| 인프라, 의존성, 빌드 파일 | `PLAN.md`도 |

## 읽었는지 아는 법

- 대화 기록의 자리는 hook 입력의 `transcript_path`다. 하위 에이전트는 자기 기록(`agent_transcript_path`, 없으면 `<세션>/subagents/agent-<id>.jsonl`)만 보고, 그것도 없으면 세션 기록에서 그 에이전트의 줄만 본다. 그래서 하위 에이전트가 읽은 것은 자기 변경만 풀어 준다.
- Read의 결과에 있는 줄을 제자리에 모은다. 나눠 읽은 것은 합쳐진다. 모은 줄이 지금 파일과 모두 같아야 읽은 것이다.
- **마지막 대화 요약(`compact_boundary`) 뒤만 센다.** 요약되면 본문이 문맥에서 사라지므로 다시 읽어야 한다. `/clear`는 새 기록을 시작한다.
- AI 자신의 Write와 Edit, MultiEdit는 아는 내용에 반영한다. 그래서 자기가 고친 문서를 다시 읽으라고 하지 않는다. 일부만 읽은 문서를 고치면 읽지 않은 것으로 돌린다.
- `progress.md`는 덧붙이기만 하는 기록이라, 한 번이라도 읽었으면 된다.
- Read를 불렀지만 결과가 아직 없거나 오류로 끝났으면 읽지 않은 것이다. Read와 Edit를 한 응답에 함께 보내면 막힐 수 있고, 다시 보내면 통과한다.
- Read 도구로 읽은 것만 센다. Bash의 `cat`은 세지 않는다.

막을 때의 까닭은 셋이다: `not read in this session`, `changed since you read it`, `only lines … read`.

## 큰 대화 기록

대화 기록은 수백 MB가 될 수 있고 hook은 고칠 때마다 돈다.

- 그 에이전트의 마지막 `compact_boundary`를 파일의 뒤에서부터 찾고, 그 뒤만 읽는다.
- 4MB 조각(`CHUNK`, `transcript-lines.mjs`)으로 읽는다. 조각에 찾는 문서 이름, `compact_boundary`, 결과를 기다리는 Read의 번호가 없으면 풀지 않고 건너뛴다.
- 뒤에서 찾기는 시작할 자리만 정한다. 앞으로 읽는 쪽이 요약 표시를 만날 때마다 다시 시작하므로, 찾기가 놓쳐도 느려질 뿐 판단은 같다.

## 대화 기록 지키기

판단이 대화 기록에 기대므로 `guard.mjs`(`inTranscripts`)가 AI가 그것을 쓰고, 덮고, 옮기고, 지우는 것을 막는다. Claude Code의 `projects/` 폴더 전부이고, 프로젝트마다 있는 `memory/`와 읽기는 연다. Codex의 세션 기록도 같다.

## 같은 파일이 하는 다른 일

- AI가 목차의 바탕이 되는 문서를 쓰면 `docs/wiki/index.md`를 다시 만든다(PostToolUse).
- 세션이 시작될 때(`sessionStart`) 문서 목록(한 줄씩, 본문 없이. 위키는 `paths`가 있는 페이지만이고 나머지는 목차를 가리키는 한 줄), 질문에 답하는 법, 진행 중인 작업을 모델에게 알린다. 페이지가 늘어도 세션이 길어지지 않게 하려는 것이다. 옛 버전의 읽은 기록(`.pmaster/state/docs-read/`)은 이때 지운다.

이 파일은 `docs-index.mjs`에서 옛 판에도 있는 함수만 가져온다. 업데이트할 때 자기가 고친 옛 `docs-index.mjs`를 남긴 프로젝트가 있고, 거기 없는 이름을 가져오면 hook이 시작하지 못해 읽기 강제가 말없이 꺼진다. 그래서 목차의 자리(`WIKI_INDEX`)도 직접 적는다. 문서의 자리와 켜는 표시는 [서비스 위키의 뼈대](service-wiki.md)에 있다.

## 막지 않는 때와 한계

- 대화 기록이 없거나 읽지 못할 때, Read의 결과를 알아볼 수 없을 때(Claude Code의 형식이 바뀐 때)는 막지 않고 `additionalContext`로 AI에게 경고한다. 다시 읽어도 풀리지 않기 때문이다. hook 자신의 오류도 작업을 막지 않는다.
- Bash에서는 리디렉션과 `tee`로 쓰는 파일만 본다(`plan-gate.mjs`의 `targets`).
- 스스로 파일을 쓰는 스크립트는 보지 못한다. 이것은 대화 기록 지키기도 같다(첫 번째 겹).
- 대화 기록의 모양은 Claude Code의 공식 문서에 없다. 바뀌면 이 파일을 고친다. `scripts/test/records-cleanup.test.mjs`의 `docs-read-transcript`가 지금 모양을 고정한다.
- 한 번도 요약되지 않은 400MB 기록은 한 번에 약 1.2초가 든다(2026-12-17에 잼). 결과를 저장해 두는 방법은 하지 않기로 했다([결정](../decisions/update-and-records.md)).

## 확인하지 않은 것

- 실제 하위 에이전트의 hook 입력에 `agent_transcript_path`가 오는지는 보지 않았다. 시험은 만든 대화 기록으로 한다. 하위 에이전트의 기록 파일이 생기기 전에 hook이 도는 때도 보지 않았다.
- 대화 기록 지키기(`inTranscripts`)는 hook 입력을 만든 시험으로만 확인했다. 실제 세션에서는 보지 않았다.

원본: `product/features/records-cleanup/`, `product/features/records-cleanup-fixes/`의 기획서(커밋 99839c5b), `product/features/wiki-frame/`, `product/features/wiki-plans-guides/`의 기획서(커밋 51a81996)
