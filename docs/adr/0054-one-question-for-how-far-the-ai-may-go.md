---
description: Read when you wonder why one question sets the commit, push and merge settings, why the setting names stayed, or why the AI cannot answer it or open it for the person.
---
# 0054 AI가 어디까지 해도 되는지 질문 하나로 정한다

- 날짜: 2026-12-28
- Status: 질문 하나와 네 단계, 설정 이름을 그대로 두는 것, 그 자리에서 커밋을 묻는 것은 사용자 결정(2026-12-25). 방법은 accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/ai-level/` (TASKS.md T-145)

## 맥락

커밋, push, PR, 자동 병합이 저마다 다른 설정이라 다섯 이름을 이해해야 했고, 켠 뒤 커밋도 따로 해야 했다.

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 단계를 적는 곳 | 적지 않고 git 값에서 계산 | 새 설정 `git.level`: 값과 단계가 어긋날 수 있음 |
| `/pmx-auto`가 꺼져 있을 때 | 터미널 명령을 알려 줌 | 창에서 물어 바로 켬: 꺼져 있을 때는 AI가 조종하는 창을 사람의 창과 가를 수 없고, main에 머지해야 켜지므로 바로 시작하지도 못함 |
| 새 프로젝트의 질문 | "작업 방식" 자리에서 묻고 예전 질문은 "직접 정하기" 아래에 | 둘 다 묻기: 답이 서로 어긋날 수 있음 |
| 앞의 두 단계의 `needPR` | 그대로 두고 PR을 거친다고 말함 | 끔: 팀의 규칙을 AI 권한 질문이 말없이 풂 |
| `dev`에 합치는 프로젝트의 밤샘 자동 병합 | 고를 수 없고 까닭을 보임 | 고르게 함: 자율 작업은 늘 `main`에 머지해 `dev`를 건너뜀 |
| PR로만 합치는 브랜치에서 커밋 | 새 브랜치에 커밋 | 그 자리에 커밋: 올릴 수 없는 커밋이 main에 남음 |
| 다른 작업의 브랜치에서 커밋 | 묻지 않고 합치는 브랜치로 가라고 함 | 그 브랜치에 커밋: 설정이 다른 작업의 PR에 섞이고, 그 작업은 자율 작업에 넘길 수 없게 됨 |

## 결정

- 단계는 `scripts/lib/git-config.mjs`의 `LEVELS` 표 하나에 있고, 명령·마법사·답 파일이 모두 이것을 쓴다. 글은 `scripts/lib/auto/text.mjs`의 `levels`에 있다.
- `git.autoMerge`는 남긴다. 실행기와, AI가 창을 조종하지 못하게 하는 guard 규칙이 이것을 본다.
- 켜는 것은 사람만 한다. 명령과 새 프로젝트의 설정 화면은 Claude Code 안과 터미널이 아닌 곳에서 거절하고, guard는 AI가 이것을 실행하거나 다른 창에 치는 것을 막는다. 명령 뒤에서 설정을 저장하는 곳과, 자동 병합이 켜진 프로젝트를 만드는 함수(`projectFiles`)도 Claude Code 안에서는 거절한다(`git-config.mjs`의 `requirePerson`). 답 파일은 AI가 쓰므로 `aiLevel: "auto"`를 받지 않는다.

## 결과

- 단계에 맞지 않게 직접 맞춘 설정은 그대로 두고 "직접 맞춘 설정"이라고 보인다.
- PR까지에서 낮추면 `needPR`은 켜진 채 남는다. 그것까지 끄려면 `scripts/pmx-init --mode fast`를 쓴다. 아직 커밋하지 않은 선택은 프로젝트의 규칙이 아니므로, 다른 단계를 고르면 커밋된 설정에서 다시 시작해 `needPR`도 되돌아간다.
- 이 명령이 만든 브랜치는 그 설정이 합치는 브랜치에 아직 없을 때만 이어서 쓴다. 스쿼시로 머지된 뒤에 남은 브랜치에 더 커밋하면 PR이 충돌한다.
- guard는 명령 글을 읽는 첫 겹이라 모든 우회를 막지는 못한다. 자동 병합은 GitHub의 main에도 켜져 있어야 하고, 이 설정을 바꾸는 PR은 자율 작업이 머지하지 않는다.
