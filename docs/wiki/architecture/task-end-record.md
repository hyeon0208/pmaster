---
description: 기능·버그 작업을 끝낼 때 고친 위키 페이지나 이유를 남기게 하는 검사: 무엇을 언제 보나, 실패와 알림, 종류를 찾는 법, 따로 돌리는 명령
paths:
  - scripts/lib/verify/wiki-record.mjs
---
# 작업 끝의 위키 기록

기능이나 버그 작업을 끝내면 그 작업이 고친 위키 페이지를, 고칠 것이 없으면 이유를 그 기능의 `progress.md`에 한 줄로 남긴다. `scripts/verify`가 이 줄을 검사한다. 위키가 코드보다 낡으면 질문에 틀린 답을 하기 때문이다. 왜 이렇게 정했는지는 `docs/adr/0065`와 [결정](../decisions/service-wiki.md)에 있다.

```markdown
- 2026-12-30 task: T-135 (feature)
- 2026-12-30 wiki: docs/wiki/architecture/orders.md, docs/adr/0070-order-lock.md
```

고칠 것이 없으면 `- 2026-12-30 wiki: none, <이유>`.

## 흐름

```mermaid
flowchart TD
  A["이 변경에서 새로 끝난 작업"] --> D{"문서 검사를 켰나 (지금 또는 merge-base)"}
  D -->|아니오| P[보지 않음]
  D -->|예| B{"task: 줄의 종류"}
  B -->|refactor, other| P
  B -->|없음| N[알림]
  B -->|새 줄에 모르는 낱말| F[실패]
  B -->|feature, bug| C{"wiki: 줄"}
  C -->|없음, 이유 없음, 틀린 페이지| F
  C -->|바뀐 페이지, none과 이유| O[통과]
```

## 무엇을 보나

- 볼 작업: 지금 `TASKS.md`에서 끝났고(`Completed`이거나 체크됨, `In Progress`가 아님) merge-base의 `TASKS.md`에서는 끝나지 않은 번호. 커밋하지 않은 변경도 센다. merge-base에 없던 번호가 바로 끝난 것도 든다. main의 push에서는 merge-base가 HEAD라 볼 것이 없다.
- dev에 모으는 프로젝트(`git.mergeInto`가 `dev`): `origin/dev`에서 이미 끝난 작업은 보지 않는다. dev를 main에 올리는 PR은 main과 견주어 그동안의 작업이 모두 새로 끝난 것으로 보이는데, 그 작업은 dev에 들어올 때 보았고 그 뒤 다른 작업이 페이지를 옮겼을 수 있다. dev에 없는 작업(main에 바로 넣는 급한 수정)은 본다.
- 켜진 프로젝트: `docs-index.mjs`의 `docsOn`과 같은 자리의 같은 표시로 안다. merge-base에 표시가 있었으면 이 변경이 지웠어도 켜진 것이다: 같은 변경에서 검사를 끌 수 없다.
- 종류: 그 작업의 `task:` 줄을 모두 보고 하나라도 `feature`나 `bug`면 검사한다. 마지막 줄만 보면 이어서 하며 더한 줄이나 사이에 끼어든 다른 작업 때문에 검사가 꺼진다. 단계 계산([작업 목록과 이어 하기](status-and-resume.md))이 마지막 줄부터 읽는 것과 다르다. merge-base에 있던 `task:` 줄의 종류와 `TASKS.md`의 `feature:`도 함께 본다: 같은 변경에서 `(feature)`를 `(refactor)`로 바꾸거나 줄을 지워도 `wiki:` 줄이 있어야 한다. 잘못 적은 종류를 바로잡는 것이면 `wiki: none, <이유>`를 함께 적는다.
- 모르는 종류: 이 변경이 더한 줄의 괄호 안이 낱말 하나인데 넷에 없으면 어느 언어든 실패한다(`(featrue)`, `(기능)`).
- `wiki:` 줄: 그 작업의 `task:` 줄부터 다른 작업의 `task:` 줄 앞까지에서만 찾고, 여럿이면 마지막 것을 본다.

| 적은 것 | 결과 |
|---|---|
| 위키 페이지, `docs/adr/`의 결정 기록, `docs/topics/`의 주제 문서, `product/PRODUCT.md`, `product/GLOSSARY.md`이고 이 변경에서 바뀜(git에 아직 더하지 않은 새 파일도) | 통과 |
| 없는 파일, 바뀌지 않은 페이지, 다른 자리, 자동 목차, README가 하나라도 있음 | 실패, 그 경로를 말함 |
| `none`과 이유 | 통과. 이유가 맞는지는 검토자가 봄 |
| `none`뿐이거나, 이유가 기호·보이지 않는 문자·`<이유>` 같은 틀의 글뿐임 | 실패 |

앞선 PR에서 이미 고친 페이지는 `none`과 그 페이지를 이유로 적는다. 지운 페이지는 적을 수 없고 내용을 이어받은 페이지를 적는다.

이유는 공개될 수 있으므로 비밀 값, 개인정보, 고치지 않은 보안 문제를 적지 않는다. 검사가 화면에 되풀이하는 글은 한 줄로 자르고 제어 문자를 뺀다(`clip`).

알림은 판정을 바꾸지 않는다. 이 변경이 더한 `task:` 줄에 종류가 없을 때, `TASKS.md`에 `feature:`가 없을 때, `progress.md`나 그 작업의 `task:` 줄이 없을 때 나온다. 이 검사보다 먼저 시작한 작업을 막지 않으려는 것이다.

## 따로 돌리기

`node scripts/lib/verify/wiki-record.mjs [--root <폴더>]`는 같은 함수(`wikiRecords`)만 돌린다. 다른 검사와 테스트는 돌리지 않는다. 고칠 것이 있으면 1, 견줄 기준 브랜치가 없으면 2로 끝난다. 본 작업의 번호를 말하고, 아직 `In Progress`인 작업은 이름을 대며 옮긴 뒤 다시 돌리라고 한다: 옮기기 전에 돌려 아무것도 보지 않고 통과한 것을 확인으로 여기지 않게 한다.

- pmx-run 4절이 작업을 `Completed`로 옮긴 뒤 돌리라고 하고, 자율 작업의 리더는 첫 지시에서 듣는다(`auto/prompts.mjs`의 `leaderPrompt`).
- PR에서는 `Verify (base checks)`가 main의 `scripts/verify`로 보므로, PR이 이 파일을 고쳐 스스로를 통과시킬 수 없다.
- 이 파일은 `docs-index.mjs`에서 아무것도 가져오지 않고 표시와 페이지의 자리를 스스로 적는다. 업데이트할 때 자기가 고친 옛 `docs-index.mjs`를 그대로 두는 프로젝트가 있는데, 거기 없는 이름을 가져오면 `scripts/verify` 전체가 시작하지 못한다. 표시나 자리를 바꾸면 두 파일을 함께 고친다.

## 한계

- 종류를 적지 않으면 알림만 나온다. 이 검사보다 먼저 시작한 작업이 모두 끝나면 실패로 바꿀 수 있다.
- 페이지의 내용이 맞는지, 이유가 타당한지는 보지 않는다.
- 모르는 종류의 일부와 작업 목록에서 사라진 작업은 실패로 잡지 않는다. 검토자가 본다.

## 확인하지 않은 것

- 실제 밤샘 자율 작업의 리더가 이 줄을 쓰고 명령을 돌리는지는 보지 않았다.

원본: `product/features/wiki-task-end/`, `product/features/service-wiki/`의 기획서(커밋 51a81996)
