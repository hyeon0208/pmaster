---
description: Read when you wonder why scripts/pmx-config github scans before it makes a repository, why it leaves most rules alone, or why the guard refuses gh repo create whatever git.autoPush says.
---
# 0056 GitHub에 올리고 보호하는 것은 사람이 치는 명령 하나로 한다

- 날짜: 2026-12-29
- Status: 사람이 치는 명령 하나와 공개·비공개만 묻는 것은 사용자 결정(2026-12-25). 방법은 accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/github-setup/` (TASKS.md T-146)

## 맥락

자율 작업을 쓰려면 GitHub 저장소, 첫 push, main 보호 규칙이 있어야 하는데, 빈 저장소를 손으로 만들고 JSON이 든 여러 줄을 차례로 붙여 넣어야 했다. guard는 AI가 규칙을 바꾸지 못하게 하므로 AI가 대신할 수 없다.

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 명령의 자리 | `scripts/pmx-config github`: 사람만 치는 설정 명령이 모여 있고 모든 프로젝트에 있음 | `scripts/pmx-init --github`를 넓힘: pmaster 원본에만 있음. 새 스크립트: 배울 이름이 늘어남 |
| 비밀 값 검사 | 저장소를 만들기 전에, 올릴 커밋의 번호로 | CI에 맡김: 이미 올라간 뒤에 찾음. 브랜치 이름으로: 없는 이름은 0개를 검사하고 통과함 |
| 이미 있는 규칙 | 그대로 둠. 강제 push와 삭제만 막는 규칙만 더 엄격하게 바꿈 | 늘 바꿈: API가 규칙을 통째로 바꾸므로 사람이 더한 것이 사라짐. 늘 둠: 먼저 올리고 나중에 자율 작업을 켜면 약한 규칙이 남음 |
| 필수 검사 | GitHub의 그 브랜치의 CI에 있는 것만 | 늘 둘 다: 없는 검사를 기다리느라 어떤 PR도 머지되지 않음 |
| 규칙을 걸 수 없는 요금제 | 고르기 전에 알리고 성공으로 끝냄 | 실패로 끝냄: 규칙이 없어도 자율 작업은 시작함(`docs/adr/0033`) |
| 새 프로젝트의 설정 화면 | 명령을 보이기만 함 | 이어서 물음: Enter를 이어 누르다 올라갈 수 있음 |
| AI의 `gh repo create`, 공개로 바꾸기, 지우기 | `git.autoPush`와 상관없이 막음 | 새 명령만 막음: AI가 검사와 질문 없이 공개할 수 있음 |

## 결정

- 명령은 상태를 보고 남은 것만 한다(`scripts/lib/github-setup.mjs`). 진행 기록을 따로 두지 않으므로 중간에 실패해도 같은 명령으로 이어 간다.
- main이 이미 GitHub에 있으면 아무것도 올리지 않는다. 규칙은 그 폴더가 아니라 GitHub의 브랜치에 있는 설정과 CI로 정한다.
- 검사한 바로 그 커밋을 올린다. 첫 push는 pre-push를 건너뛴다: 그 hook은 main을 막고, 비밀 값 검사는 이미 했다.
- 올리는 주소가 GitHub에서 확인한 저장소와 다르면 올리지 않는다(`pushurl`, `insteadOf`).
- 비어 있는 origin이 공개이거나 다른 계정·조직의 것이면 한 번 더 묻는다. 이 명령이 방금 만든 곳이 아니기 때문이다.

## 결과

- `scripts/pmx-init --github`는 사람에게만 남긴다. Claude Code 안에서는 거절한다: AI가 검사와 질문 없이 올리는 두 번째 길이 되기 때문이다. 이 길을 없애고 하나로 합칠지는 T-233에서 정한다. (정함: `docs/adr/0063`에서 없앰)
- 공개로 올린 것은 되돌릴 수 없으므로 Enter는 비공개다.
- github.com만 된다. GitHub Enterprise Server의 주소는 GitHub가 아니라고 거절한다.
- 비밀 값 검사는 커밋 메시지와 일부러 커밋하는 `.env` 파일(`committedEnvFiles`)을 보지 않는다. 뒤의 것과, 목록에 없는데 커밋에 있는 `.env` 파일은 올리기 전에 이름을 보인다.
- git 2.41보다 오래되면 올리지 않는다: `.gitattributes`가 숨긴 파일을 검사가 건너뛴다.
- guard는 명령 글을 읽는 첫 겹이라 모든 우회를 막지는 못한다.
