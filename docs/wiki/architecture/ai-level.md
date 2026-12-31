---
description: AI에게 어디까지 맡길지 묻는 질문 하나: 네 단계와 git 설정, 지금 단계를 아는 법, 바꾼 설정을 그 자리에서 커밋하는 법, 사람만 바꾸게 하는 것
paths:
  - scripts/lib/git-config.mjs
  - scripts/lib/pmx-config.mjs
---
# AI에게 맡기는 단계 (`scripts/pmx-config ai`)

"AI가 어디까지 해도 될까요?" 하나에 답하면 커밋, push, PR, 머지 설정이 함께 정해진다. 새 프로젝트의 설정 화면, 연결(`/pmx-adopt`), 이미 쓰는 프로젝트에서 같은 질문이다. 단계마다의 값은 [설정 문서](../../pmaster/configuration.ko.md)에 있고 코드에서는 `git-config.mjs`의 `LEVELS` 표 하나다. 질문의 글은 `scripts/lib/auto/text.mjs`의 `levels`에 있다.

## 단계와 설정

- 단계는 저장하지 않는다. 표에 적힌 값만 보고 지금 단계를 계산한다(`levelOf`). 앞의 두 단계(명령만, 커밋까지)는 `needPR`을 보지 않고 바꾸지도 않는다. 맞는 단계가 없으면 "직접 맞춘 설정"이라고 보인다.
- `mergeInto`와 다른 설정은 바꾸지 않는다. `mode`는 값에 맞는 이름(`fast`, `team`, `custom`)이 된다.
- `mergeInto`가 `dev`면 "밤샘 자동 병합까지"는 까닭을 보이고 고를 수 없다. 자율 작업은 늘 `main`에 머지한다. `auto on`으로 켜는 길은 남아 있다.
- PR까지에서 낮추면 `needPR`은 켜진 채 남고 그렇게 말한다. 그것까지 끄려면 `scripts/pmx-init --mode fast`를 쓴다.

| 명령 | Enter만 치면 | 입력이 끊기면 |
|---|---|---|
| `scripts/pmx-config ai` | 지금 그대로 | 바꾸지 않음 |
| `scripts/pmx-config auto` | "밤샘 자동 병합까지". 고를 수 없으면 지금 그대로 | 바꾸지 않음 |
| `scripts/pmx-config auto on`, `auto off` | 단계를 묻지 않고 `autoMerge`만 바꿈 | |

## 바꾼 설정을 커밋하기 (`offerCommit`)

바뀐 값을 전과 후로 보인 뒤 "지금 커밋할까요?"를 묻는다. push와 PR은 언제나 사람이 하고, 칠 명령을 보인다.

```mermaid
flowchart TD
  S[설정을 파일에 저장] --> B{어느 브랜치}
  B -->|"합치는 브랜치(mergeInto)"| O{"다른 커밋하지 않은 변경"}
  B -->|"이 명령이 만든, 아직 열린 브랜치"| O2{"다른 커밋하지 않은 변경"}
  B -->|다른 작업의 브랜치| E["묻지 않음. 합치는 브랜치로 가는 명령을 보임"]
  O -->|있음| M["묻지 않음. 무엇이 섞였는지와 명령을 보임"]
  O -->|없음| Q[커밋할지 물음]
  O2 -->|있음| M
  O2 -->|없음| Q2[커밋할지 물음] --> C
  Q --> P{PR로만 합치나}
  P -->|아니요| C[그 자리에 커밋]
  P -->|예| N["새 브랜치 chore/ai-level-단계에 커밋"]
```

- 커밋에는 `workflow.config.json`만 들어간다. 스테이지해 둔 다른 파일은 그대로 남는다.
- 다른 작업의 브랜치에서 묻지 않는 까닭: 설정이 그 작업의 PR에 섞이고, 그 작업을 자율 작업에 넘길 수 없게 된다.
- 이 명령이 만든 브랜치인지는 이름(`chore/ai-level-…`, `chore/auto-merge-…`), 바뀐 파일이 설정뿐인지, 합치는 브랜치에 그 설정이 아직 없는지로 안다(`isSettingBranch`). 스쿼시로 머지된 뒤 남은 브랜치에 더 커밋하면 PR이 충돌한다.
- 커밋이 거절되거나 브랜치 이름이 이미 있으면 처음 브랜치로 돌아오고, 바꾼 설정은 파일에 남기고, 까닭과 명령을 보인다. 명령의 브랜치는 비어 있는 이름(`…-2`)이다. hook을 건너뛰지 않는다.
- 고르기만 하고 커밋하지 않은 단계는 아직 프로젝트의 설정이 아니다. 다른 단계를 고르면 커밋된 설정에서 다시 시작한다(`pickedFrom`).
- PR을 거치면 머지될 때까지 합치는 브랜치의 설정은 전과 같다고 말한다.

## 새 프로젝트와 연결

- 답 파일에는 `aiLevel`을 적고 `pmx-init`이 git 값으로 바꾼다(`answers.mjs`의 `levelAnswers`). 함께 적을 수 있는 git 값은 `mergeInto`뿐이고, 그것이 `dev`면 어느 단계든 `needPR`이 켜진다. `gitMode`, `needPR`, `autoCommit`, `autoPush`와 함께 적거나 모르는 값이면 거절한다. `aiLevel`이 없는 답 파일은 전과 같다.
- 답 파일의 `"auto"`는 거절한다. 답 파일은 AI가 쓴다.
- 설정 화면에서 처음 골라져 있는 것은 "명령만 보여 주기"다.

## 사람만

- 이 명령은 터미널이 아니거나 AI 세션이면 거절한다(`isAgentSession`). 저장하는 함수도 스스로 거절한다(`requirePerson`): 입구 하나에만 기대지 않는다.
- guard는 AI가 이 명령을 치거나 다른 창에 대신 치는 것을 `autoMerge`와 상관없이 막는다.
- guard는 명령 글을 읽는 첫 겹이다. 자동 병합은 GitHub의 main에도 켜져 있어야 하고, 그 설정을 바꾸는 PR은 사람이 머지한다([머지 정책](../policy/autonomous-merge.md)).

옛 설정 키(`branchStrategy`, `mainAutoCommit`, `mainLanding`, 맨 위의 `autoPush`)가 있는 설정은 이 명령이 `git` 블록으로 옮겨 적는다.

## 확인하지 않은 것

- 실제 GitHub에 올리고 PR을 여는 것, `/pmx-start`와 `/pmx-adopt`의 실제 창에서 이 질문을 하는 것.
- 영어와 중국어 글은 원어민이 확인하지 않았다.

왜: [0054](../../adr/0054-one-question-for-how-far-the-ai-may-go.md). 거기 없는 것은 [결정](../decisions/projects.md)에 있다.

원본: 기획서, 검토 기록과 진행 기록(커밋 914070dc) `product/features/ai-level/`
