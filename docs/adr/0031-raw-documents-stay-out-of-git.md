---
description: Read when you wonder why docs/raw/ is ignored by git, why some projects do not get that rule, why pmx-wiki writes without an intent and acceptance items, or want to change any of these.
---
# 0031 받은 문서의 원본은 git에 올리지 않고, 승인받은 계획대로만 위키에 쓴다

- 날짜: 2026-12-25
- Status: accepted by 자율 작업 (not reviewed by a person). 원본을 `docs/raw/`에 두고 git에 올리지 않는 것과 승인 뒤에 쓰는 것은 hyeonjun이 기획에서 승인함(2026-12-25, `product/features/service-wiki/intent.md`). 나머지는 자율 작업이 정함
- 기능: `product/features/wiki-ingest/` (TASKS.md T-140)

## 맥락

사람이 준 기획안과 자료를 위키로 옮기는 스킬 `pmx-wiki`를 만든다. 원본에는 비밀이나 공개하지 않은 내용이 있을 수 있고, 저장소는 공개일 수 있다.

## 선택지

| 항목 | 고른 것 | 버린 것과 이유 |
|---|---|---|
| 무시 규칙의 자리 | `.gitignore`의 pmaster 블록 | 스킬이 만드는 `docs/raw/.gitignore`: 사람이 먼저 파일을 넣으면 막지 못함 |
| 이미 `docs/raw/`를 커밋한 프로젝트 | 규칙을 넣지 않고 알림 | 그대로 넣기: 새 파일이 조용히 커밋에서 빠짐 |
| 쓰고 반영하는 길 | 승인 기록만 남기고 `pmx-run`처럼 반영 | 문서마다 기획서와 완료 기준: 무거워서 쓰지 않게 됨 |
| 원본과의 대조 | 새 문맥의 Claude 하위 에이전트 | `scripts/review`: 다른 회사 모델에 보낼 수 있음 |
| 스킬을 부르는 방법 | 꺼 두고 `AGENTS.md`의 한 줄이 가리킴 | 켜 두기: 받은 문서 안의 글이 스킬을 부를 수 있음 |

## 결정

- `/docs/raw/`는 새 프로젝트, 연결, 업데이트의 pmaster 블록에 들어간다(`RAW_RULE`). 0013이 정한 블록의 내용에 이 줄이 더해진다. 규칙이 이미 있는 프로젝트에서는 빼지 않는다. 억지로 커밋한 원본 하나 때문에 나머지가 드러나면 안 된다.
- 스킬은 원본을 두기 전에 `git check-ignore`로 다시 확인하고, 무시되지 않으면 두지 않는다.
- 비밀 값, 개인정보, 고치지 않은 보안 문제는 승인해도 쓰지 않는다.
- 사람이 없는 실행에서는 계획만 보여 준다.

## 결과

- 원본은 그 컴퓨터의 그 폴더에만 있다. 폴더를 지우면 사라지고, CI는 대조를 되풀이할 수 없다.
- 승인을 기다리는 것은 스킬의 글이 정할 뿐 hook이 막지 않는다. 어기는 일이 보이면 막는 장치를 다시 정한다.
