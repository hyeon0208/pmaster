---
description: Read when you wonder why scripts/verify, not check:docs, asks a finished feature or bug for its wiki line, why a task line without a kind is only a note, or want to accept other places or judge the reason.
---
# 0065 끝난 기능·버그 작업은 고친 위키 페이지나 이유를 기록하고, scripts/verify가 검사한다

- 날짜: 2026-12-30
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/wiki-task-end/` (TASKS.md T-135). 큰 기획은 `product/features/service-wiki/intent.md`(사람 승인)

## 맥락

작업을 끝낼 때 문서를 고치라는 지침은 있지만 확인하는 곳이 없었다. 빠뜨려도 아무도 모르고, 위키가 낡으면 질문에 틀린 답을 한다. 승인된 기획은 기록의 모양과 "먼저 시작한 작업은 막지 않는다"까지 정했고, 검사의 자리와 자세한 규칙은 정하지 않았다.

## 선택지

| 정할 것 | 고른 것 | 고르지 않은 것과 까닭 |
|---|---|---|
| 검사의 자리 | `scripts/verify`, 같은 함수를 따로 돌리는 명령 | `check:docs`: PR의 base checks가 main의 것으로 돌리지 않아, PR이 검사를 느슨하게 고칠 수 있음 |
| 작업 종류 | `feature`, `bug`, `refactor`, `other` | 셋만: 문서 작업이나 잡일을 구조 정리라고 적게 되어 기록이 거짓이 됨 |
| 종류를 찾는 줄 | 지금과 merge-base에 있는 그 작업의 모든 `task:` 줄 | 마지막 줄만: 이어서 하며 더한 줄 하나로 검사가 꺼짐. 지금의 줄만: 같은 변경에서 종류를 바꾸거나 지워 검사를 끌 수 있음 |
| 새 줄의 모르는 낱말 하나(어느 언어든) | 실패 | 알림: 밤에는 볼 사람이 없어 오타 하나로 검사가 꺼짐 |
| dev에 모으는 프로젝트의 main 릴리즈 | `origin/dev`에서 이미 끝난 작업은 보지 않음 | main과만 견주기: 지난 릴리즈 뒤의 작업을 모두 다시 보아, 나중 작업이 옮긴 페이지 때문에 실패함 |
| 적은 페이지 | 자리가 맞고, 있고, 이 변경에서 바뀌었는지 봄 | 적기만 하면 통과: 고치지 않은 페이지를 적어도 모름 |
| 이유 | 비었거나 틀의 글 그대로일 때만 실패 | 길이나 낱말로 판정: 뜻은 명령이 판정할 수 없어 검토자가 봄 |

## 결정

- 이 변경에서 새로 끝난 기능·버그 작업에 맞는 `wiki:` 줄이 없으면 `scripts/verify`가 실패한다. 종류나 기능 폴더가 없는 작업은 알리기만 한다.
- pmaster의 문서 검사를 켠 프로젝트만 본다. 켰는지는 지금과 merge-base를 함께 본다.
- 승인된 네 자리(위키 페이지, 결정 기록, 용어집, `PRODUCT.md`)에 아직 옮기지 않은 주제 문서(`docs/topics/`)를 더했다. 그런 문서는 있는 자리에서 고치기 때문이다.

자세한 규칙은 [작업 끝의 위키 기록](../wiki/architecture/task-end-record.md)에 있다.

## 결과

- 기능이나 버그를 끝내는 PR마다 기록이 한 줄 는다. 고칠 페이지가 없는 작은 버그도 이유를 적어야 한다.
- 종류를 적지 않은 작업은 여전히 지나간다. 이 검사보다 먼저 시작한 작업이 모두 끝나면 실패로 바꿀지 다시 정한다.
