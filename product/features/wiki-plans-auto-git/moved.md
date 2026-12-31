# 옮긴 기록(wiki-plans-auto-git)

원본(`product/features/`의 22개 파일, 커밋 30693d4a)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 함께 만드는 기본 수(3이 아니라 2), 바뀐 설정을 되돌리는 방법(이름마다가 아니라 파일 원문), 리더가 없는 단계(지금은 견주고 되돌림), 재개할 때의 확인(지금은 origin도 견줌), 작업 목록의 충돌(지금은 규칙으로 풂), 검토자가 사람의 폴더를 듣지 못한 때(지금은 자기 폴더에서 목록을 읽음), 이 컴퓨터의 추적 ref `origin/main`(지금은 실행기가 받은 main을 옮기며 맞춤).
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)이 적힌 것은 원문이 거기에 있다. 원본이 말하는 `docs/INDEX.md`는 지금 `docs/wiki/index.md`, `docs/topics/autonomous-work.md`는 위키의 자율 작업 페이지들이다.
- `cut-off-wait`에는 기획서가 없었다. 남는 `progress.md`에서 배운 것만 `docs/wiki/lessons/autonomous-git.md`로 옮겼다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `split-work/intent.md` | 1-4 | 제목, 상태(승인, 2026-12-23) | `docs/wiki/decisions/autonomous-git.md`의 "큰 작업 나누기". 기준은 `product/features/split-work/acceptance.json`에 남음 |
| `split-work/intent.md` | 5-6 | 무엇·누구 | `docs/wiki/architecture/split-work.md`의 첫 문단 |
| `split-work/intent.md` | 7-13 | 성공 기준 여섯 | `docs/wiki/architecture/split-work.md`의 "나누기", "명령", "자동 머지를 켠 저장소", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기". 기준은 `product/features/split-work/acceptance.json`에 남음 |
| `split-work/intent.md` | 14-21 | 결정표: PR 하나, 자동 머지 켬과 끔, 실행하는 곳 | `docs/wiki/decisions/autonomous-git.md`의 "큰 작업 나누기" |
| `split-work/intent.md` | 22-26 | 아래 절을 가리키는 두 줄, 인터뷰 생략 | 옮기지 않음: 가리키기만 하는 줄이고, 인터뷰를 생략한 까닭은 그 기획의 절차 기록임 |
| `split-work/intent.md` | 27-28 | 그때 있던 것과 없던 것 | `docs/wiki/architecture/split-work.md`의 "명령". 없던 것은 모두 만들어졌음 |
| `split-work/intent.md` | 29-33 | 두 단계: 나누기 제안과 PR 목록, 실행기가 동시에 하기 | `docs/wiki/architecture/split-work.md`의 "나누기", "명령", "자동 머지를 켠 저장소", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기" |
| `split-work/intent.md` | 34-44 | 흐름도 | `docs/wiki/architecture/split-work.md`의 첫 그림 |
| `split-work/intent.md` | 45-47 | 왜: 하나씩 해서 오래 걸림, 창을 여는 것이 막혀 있음 | `docs/wiki/decisions/autonomous-git.md`의 "큰 작업 나누기", `docs/wiki/architecture/split-work.md`의 "자동 머지를 켠 저장소" |
| `split-work/intent.md` | 48-52 | 범위 밖: 관문 밖의 머지, 배포, 여러 컴퓨터 | `docs/wiki/architecture/split-work.md`의 "자동 머지를 켠 저장소", "확인하지 않은 것과 한계" |
| `split-work/intent.md` | 53-55 | 용어: 조각 | `docs/wiki/architecture/split-work.md`의 "나누기" |
| `split-work/intent.md` | 56-57 | 결정: 나누기에 "네"는 머지 승인이 아님 | `docs/wiki/architecture/split-work.md`의 "자동 머지를 켠 저장소", `docs/wiki/decisions/autonomous-git.md`의 "큰 작업 나누기" |
| `split-work/intent.md` | 58-59 | 결정: 혼자 머지돼도 깨지지 않게, 조각마다 폴더와 기준 | `docs/wiki/architecture/split-work.md`의 "나누기", `docs/wiki/decisions/autonomous-git.md`의 "큰 작업 나누기" |
| `split-work/intent.md` | 60-61 | 결정: 2단계는 T-087 뒤에 | 옮기지 않음: 두 작업의 순서였고 둘 다 끝남 |
| `split-work/intent.md` | 62-64 | AI가 정한 것: 기본 3 | `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기". 사람이 기본 2로 바꿈 |
| `split-work/intent.md` | 65-66 | AI가 정한 것: 크다는 기준 | `docs/wiki/architecture/split-work.md`의 "나누기" |
| `split-work/intent.md` | 67-69 | 되돌리기 어려운 결정: 한 실행기가 리더 여럿 | `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기". 원문은 `docs/adr/0027` |
| `split-work-run/intent.md` | 1-6 | 제목, 상태, 큰 그림의 자리, 인터뷰 생략 | `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기" |
| `split-work-run/intent.md` | 7-11 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/autonomous-parallel.md`의 첫 문단. 기준은 `product/features/split-work-run/acceptance.json`에 남음 |
| `split-work-run/intent.md` | 12-15 | 결정표: 동시에 도는 수, 실행기 하나 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기", `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기". 원문은 `docs/adr/0027` |
| `split-work-run/intent.md` | 16-18 | 결정표: 겹침, 순서, 머지 | `docs/wiki/architecture/split-work.md`의 "겹치는지", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기". 원문은 `docs/adr/0027` |
| `split-work-run/intent.md` | 19-20 | 결정표: 함께 쓰는 `.git`이 바뀌면, 실행기의 fetch·push·봉인 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", "실행기가 origin에 닿는 길". 원문은 `docs/adr/0027`, 설정은 `docs/adr/0032`가 바꿈 |
| `split-work-run/intent.md` | 21-21 | 결정표: `TASKS.md` 충돌은 리더가 | `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면". T-132가 바꿈 |
| `split-work-run/intent.md` | 22-25 | 아래 절을 가리키는 두 줄 | 옮기지 않음: 가리키기만 하는 줄임 |
| `split-work-run/intent.md` | 26-29 | 함께 만들기, 겹침과 순서, `after`와 `depends` | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기", "한계", `docs/wiki/architecture/split-work.md`의 "겹치는지" |
| `split-work-run/intent.md` | 30-30 | 차례로 머지하기, 차례를 갖고 내주는 때, 로그 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기" |
| `split-work-run/intent.md` | 31-31 | 실패: 보류된 것만 멈춤, 실행기의 오류, 잇단 보류 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기", `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류" |
| `split-work-run/intent.md` | 32-32 | main CI 실패 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기" |
| `split-work-run/intent.md` | 33-33 | 함께 쓰는 `.git`: 하나면 보류, 여럿이면 아무도, 이유 글, 재개의 조건 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다". 자기 폴더의 설정은 지금 보류하지 않고 폴더를 새로 만듦(`docs/adr/0032`) |
| `split-work-run/intent.md` | 34-34 | 실행기의 git: 자기 저장소, 받은 main 옮기기, push의 조건 | `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길" |
| `split-work-run/intent.md` | 35-35 | 설정과 시작 화면 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기" |
| `split-work-run/intent.md` | 36-36 | 작업 구별: 부른 폴더, 번호, 상태, 다른 리더 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기", `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것" |
| `split-work-run/intent.md` | 37-38 | 고정 검사가 도는 동안에도 다른 작업을 봄 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기" |
| `split-work-run/intent.md` | 39-50 | 흐름도 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기". 전체 흐름은 `docs/wiki/architecture/autonomous-runner.md`의 "흐름" |
| `split-work-run/intent.md` | 51-56 | 왜 | `docs/adr/0027`의 "맥락", `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길" |
| `split-work-run/intent.md` | 57-60 | 범위 밖: 관문 밖, 세션의 로그인과 홈의 설정 | `docs/wiki/architecture/autonomous-parallel.md`의 "한계", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기". 로그인은 `docs/adr/0041`이 정함 |
| `split-work-run/intent.md` | 61-63 | 범위 밖: 포트와 DB, 실제로 바뀐 파일, 충돌 자동으로 합치기 | `docs/wiki/architecture/autonomous-parallel.md`의 "확인하지 않은 것과 남은 틈", "작업 목록에서만 겹치면" |
| `split-work-run/intent.md` | 64-68 | 용어: 조각, 작업 | `docs/wiki/architecture/split-work.md`의 "나누기" |
| `split-work-run/intent.md` | 69-72 | 결정: 기준의 자리, 결정 기록 | `docs/wiki/architecture/split-work.md`의 "나누기", `docs/wiki/architecture/autonomous-parallel.md`의 첫 문단 |
| `split-work-run/intent.md` | 73-74 | 결정: 재개를 거절하는 때 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `split-work-run/intent.md` | 75-80 | AI가 정한 것: 최대 4, 이번만 다른 수, 대화 잇기, main이 고장 났을 때 | `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기" |
| `split-work-run/intent.md` | 81-82 | AI가 정한 것: LFS | `docs/wiki/architecture/autonomous-sessions.md`의 "한계" |
| `split-work-run/intent.md` | 83-85 | 되돌리기 어려운 결정 | `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기". 원문은 `docs/adr/0027` |
| `split-work-run/cross-review.md` | 1-11 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `split-work-run/cross-review.md` | 12-15 | 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `split-work-run/cross-review.md` | 16-21 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `split-work-run/cross-review.md` | 22-24 | 밀린 작업, `add-task` 번호, 순서만 필요한 작업 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기", `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기" |
| `split-work-run/cross-review.md` | 25-26 | 되돌릴 값의 자리, 실행기가 멈추는 다른 곳 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기" |
| `split-work-run/cross-review.md` | 27-28 | 빠진 기준, 작업의 `files` | 옮기지 않음: 그 기획의 글을 고친 기록임. 기준은 `product/features/split-work-run/acceptance.json`에 남음 |
| `split-work-run/cross-review.md` | 29-31 | main 고치기의 예외, 함께 쓰는 `.git`의 main, 설정 이름 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 만들기", "함께 쓰는 `.git`", "실행기가 origin에 닿는 길" |
| `split-work-run/cross-review.md` | 32-32 | 재개 때 홈 설정(하지 않음) | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다". 뒤에 T-164가 정함(`docs/adr/0063`) |
| `split-work-run/cross-review.md` | 33-35 | 폴더별 설정, 실행기 저장소의 설정 사본, "로그인이 없음"의 뜻 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", "실행기가 origin에 닿는 길", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `split-work-run/cross-review.md` | 36-37 | LFS | `docs/wiki/architecture/autonomous-sessions.md`의 "한계" |
| `split-work-run/cross-review.md` | 38-43 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `split-work-run/cross-review.md` | 44-46 | 겹침을 세는 법, `own-origin` 먼저, 리더 하나만 두기 | `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기" |
| `split-work-run/cross-review.md` | 47-58 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `split-work-run/cross-review.md` | 59-64 | 쓰지 않은 모델, 의견 | 옮기지 않음: 글이 없다는 말과 자리의 기록뿐임 |
| `split-work-run/cross-review.md` | 65-70 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `split-work-run/cross-review.md` | 71-76 | 열린 작업의 `files`를 고치는 지적 여섯 | 옮기지 않음: 그날 `TASKS.md`의 줄을 고친 기록이고 그 작업들은 끝났거나 `TASKS.md`에 있음 |
| `split-work-run/cross-review.md` | 77-78 | 다른 방법: 시작할 때 리더가 `files`를 다시 확인 | `docs/wiki/decisions/autonomous-git.md`의 "함께 만들기" |
| `tasks-md-conflict/intent.md` | 1-6 | 제목, 상태, 인터뷰 생략 | `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 7-11 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면". 기준은 `product/features/tasks-md-conflict/acceptance.json`에 남음 |
| `tasks-md-conflict/intent.md` | 12-22 | 결정표: 언제, 다른 작업의 줄, 확인, CI와 검토, 알리기 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면", `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 23-28 | `TASKS.md`를 푸는 규칙과 리더에게 주는 때 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 29-32 | `CHANGELOG.md`를 푸는 규칙, 확인 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 33-36 | 되돌리기와 로그, 두 파일만, 편집기, 이어받은 브랜치 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 37-39 | 왜: 뒤의 작업마다 세션 하나 | `docs/wiki/lessons/autonomous-git.md`의 "겪은 일" |
| `tasks-md-conflict/intent.md` | 40-41 | 최근 커밋으로 잰 수 | `docs/wiki/lessons/autonomous-git.md`의 "잰 수" |
| `tasks-md-conflict/intent.md` | 42-44 | 범위 밖: 검토를 다시 하지 않는 것 | `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면"(T-241) |
| `tasks-md-conflict/intent.md` | 45-47 | 범위 밖: 다른 파일, 작업마다 파일 하나 | `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 48-55 | 용어, 결정의 자리 | 옮기지 않음: 새 말이 없다는 말과 다른 절을 가리키는 줄뿐임 |
| `tasks-md-conflict/intent.md` | 56-59 | AI가 정한 것: 더 앞줄 찾기, 합침 커밋 | `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 60-61 | AI가 정한 것: 자기 변경 기록을 고친 브랜치 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/intent.md` | 62-64 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `tasks-md-conflict/cross-review.md` | 1-11 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `tasks-md-conflict/cross-review.md` | 12-38 | 기획 검토의 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 뒤의 표에 있고 그 표를 옮겼음 |
| `tasks-md-conflict/cross-review.md` | 39-44 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `tasks-md-conflict/cross-review.md` | 45-46 | 옮긴 줄과 바꾸지 않은 줄, 구역 안의 자리 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면", `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/cross-review.md` | 47-49 | 앞줄이 없을 때, 규칙에 맞을 때만, 같은 줄의 개수 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/cross-review.md` | 50-51 | 커밋하지 않은 파일, 까닭의 구별 | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/cross-review.md` | 52-58 | 빈 줄, 다른 파일, 편집기, 하위 줄, 번호 줄의 순서, `carry` | `docs/wiki/architecture/autonomous-parallel.md`의 "작업 목록에서만 겹치면" |
| `tasks-md-conflict/cross-review.md` | 59-64 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `tasks-md-conflict/cross-review.md` | 65-66 | 작업마다 기록 파일 나누기 | `docs/wiki/decisions/autonomous-git.md`의 "작업 목록에서만 겹치면" |
| `git-change-noticed/intent.md` | 1-6 | 제목, 상태, 인터뷰 생략 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기". 원문은 `docs/adr/0063` |
| `git-change-noticed/intent.md` | 7-11 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다". 기준은 `product/features/git-change-noticed/acceptance.json`에 남음 |
| `git-change-noticed/intent.md` | 12-15 | 결정표: 처음 상태를 두는 때, 바뀐 설정 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 원문은 `docs/adr/0063`, `docs/adr/0032` |
| `git-change-noticed/intent.md` | 16-18 | 결정표: 설정을 적는 설치, `.git/hooks`, 표시 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 원문은 `docs/adr/0063` |
| `git-change-noticed/intent.md` | 19-22 | 결정표: 재개할 때 origin, 로그인 설정, 홈의 설정 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다". 원문은 `docs/adr/0063` |
| `git-change-noticed/intent.md` | 23-25 | 아래 절을 가리키는 두 줄 | 옮기지 않음: 가리키기만 하는 줄임 |
| `git-change-noticed/intent.md` | 26-30 | 모든 단계, `.git/hooks`, 설치하는 동안의 hook | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `git-change-noticed/intent.md` | 31-36 | 꺼졌다가 재개, 재개할 때 origin | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `git-change-noticed/intent.md` | 37-50 | 흐름도 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `git-change-noticed/intent.md` | 51-56 | 왜 | `docs/adr/0063`의 "맥락" |
| `git-change-noticed/intent.md` | 57-58 | 막지 못하는 것 | `docs/wiki/architecture/autonomous-resume.md`의 "한계", `docs/wiki/architecture/autonomous-parallel.md`의 "확인하지 않은 것과 남은 틈". 원문은 `docs/adr/0063` |
| `git-change-noticed/intent.md` | 59-61 | 범위 밖: https와 ssh를 바꾼 주소 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `git-change-noticed/intent.md` | 62-65 | 범위 밖: 저장소 이름이 바뀜, `branch.*` 되돌리기, `main.mjs` 나누기 | `docs/wiki/architecture/autonomous-resume.md`의 "한계"(저장소 이름), `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기"(`branch.*`), `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기"(`main.mjs`) |
| `git-change-noticed/intent.md` | 66-69 | 용어 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `git-change-noticed/intent.md` | 70-75 | 결정: 일부만 받거나 받지 않은 의견 셋 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기". 홈의 설정은 `docs/adr/0063` |
| `git-change-noticed/intent.md` | 76-81 | AI가 정한 것: 처음 값의 자리, 옛 실행, 리더 없는 단계의 멈춤 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `git-change-noticed/intent.md` | 82-85 | AI가 정한 것: `branch.*`, 알림의 기준, 낯선 이름의 hook | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다", `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `git-change-noticed/intent.md` | 86-88 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `git-change-noticed/cross-review.md` | 1-11 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `git-change-noticed/cross-review.md` | 12-33 | 기획 검토의 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 뒤의 표에 있고 그 표를 옮겼음 |
| `git-change-noticed/cross-review.md` | 34-39 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `git-change-noticed/cross-review.md` | 40-41 | 설치와 다른 단계가 겹칠 때, 흐름도의 예외 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `git-change-noticed/cross-review.md` | 42-42 | 처음 값의 파일이 없을 때와 옛 실행 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `git-change-noticed/cross-review.md` | 43-43 | 단계 사이에 바뀐 것: 알리고 확인받지 않음 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `git-change-noticed/cross-review.md` | 44-46 | 주소에서 빼는 값, hook을 되돌리지 못할 때, 다른 remote | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `git-change-noticed/cross-review.md` | 47-49 | 보통 파일이 아닌 것, 표시의 기준, 묻기 전에 거절 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `git-change-noticed/cross-review.md` | 50-51 | 설치가 바꾼 hook을 어디에 알릴지 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `git-change-noticed/cross-review.md` | 52-57 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `git-change-noticed/cross-review.md` | 58-59 | 설치를 격리하거나 hook 설치를 끄기 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `git-replace/intent.md` | 1-6 | 제목, 상태, 계기, 인터뷰 생략 | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/intent.md` | 7-14 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기". 기준은 `product/features/git-replace/acceptance.json`에 남음 |
| `git-replace/intent.md` | 15-18 | 무엇: 표시가 하는 일 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기" |
| `git-replace/intent.md` | 19-20 | 두 변수와 넣는 곳 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기", `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것" |
| `git-replace/intent.md` | 21-21 | judge의 명령 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기", `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/intent.md` | 22-22 | 비밀 검사 | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰", `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/intent.md` | 23-23 | 대화 창의 검토자 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기" |
| `git-replace/intent.md` | 24-25 | 리더 앞뒤로 견주고 멈추기 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `git-replace/intent.md` | 26-33 | 왜: 임시 저장소에서 확인한 것 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기", `docs/wiki/lessons/autonomous-git.md`의 "겪은 일" |
| `git-replace/intent.md` | 34-36 | 범위 밖: guard로 막기 | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/intent.md` | 37-37 | 범위 밖: 고정 검사가 도는 동안의 표시 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 지금은 모든 단계를 견줌(`docs/adr/0063`) |
| `git-replace/intent.md` | 38-39 | 범위 밖: 이력이 잘린 저장소, pre-push의 판정 | `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때", "기준을 지키는 것". 둘 다 T-082에서 고침 |
| `git-replace/intent.md` | 40-40 | 범위 밖: 다른 길 하나(전부터 있던 한계) | `docs/adr/0063`의 "결과", `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈". 막지 못하는 길의 자세한 말은 옮기지 않음 |
| `git-replace/intent.md` | 41-42 | 범위 밖: CI 워크플로 | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것" |
| `git-replace/intent.md` | 43-46 | 용어 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `git-replace/intent.md` | 47-59 | 결정표 여덟 | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/intent.md` | 60-63 | AI가 정한 것: 테스트도 변수를 물려받음 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기", `docs/wiki/lessons/autonomous-git.md`의 "시험을 쓸 때" |
| `git-replace/intent.md` | 64-66 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `git-replace/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기" |
| `git-replace/questions.md` | 5-8 | 물음 1: 어떻게 막을까 | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/questions.md` | 9-12 | 물음 2: 변수를 어디에 | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/questions.md` | 13-16 | 물음 3, 4: grafts, 비밀 검사 | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/questions.md` | 17-19 | 물음 5: judge | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/questions-2.md` | 1-4 | 첫 물음의 전제가 틀렸음 | `docs/wiki/lessons/autonomous-git.md`의 "겪은 일" |
| `git-replace/questions-2.md` | 5-10 | 물음: 남은 표시를 보면 | `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/cross-review.md` | 1-10 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `git-replace/cross-review.md` | 11-14 | 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `git-replace/cross-review.md` | 15-20 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `git-replace/cross-review.md` | 21-21 | 물려받은 변수로 통과하는 테스트 | `docs/wiki/lessons/autonomous-git.md`의 "시험을 쓸 때" |
| `git-replace/cross-review.md` | 22-23 | 대화 창의 검토자, 비밀 검사의 grafts | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기", `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/cross-review.md` | 24-26 | pre-push, judge의 diff, 이력이 잘린 저장소 | `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때", "기준을 지키는 것", `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `git-replace/cross-review.md` | 27-27 | "빠뜨릴 수 없다"는 과장 | 옮기지 않음: 그 기획의 문구를 고친 기록임 |
| `git-replace/cross-review.md` | 28-30 | 남은 표시를 다시 물음, 설정 파일의 env | `docs/wiki/lessons/autonomous-git.md`의 "겪은 일", `docs/wiki/decisions/autonomous-git.md`의 "진짜 커밋 읽기" |
| `shared-git-restore/intent.md` | 1-6 | 제목, 상태(승인, 2026-12-25), 인터뷰 생략 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기". 원문은 `docs/adr/0032` |
| `shared-git-restore/intent.md` | 7-11 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 기준은 `product/features/shared-git-restore/acceptance.json`에 남음 |
| `shared-git-restore/intent.md` | 12-20 | 결정표 일곱 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기". 원문은 `docs/adr/0032` |
| `shared-git-restore/intent.md` | 21-25 | 아래 절과 검토 기록을 가리키는 줄 | 옮기지 않음: 가리키기만 하는 줄임 |
| `shared-git-restore/intent.md` | 26-29 | 함께 쓰는 설정, 추적 설정 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 지금은 이름마다가 아니라 파일 원문으로 되돌림 |
| `shared-git-restore/intent.md` | 30-32 | 자기 작업 폴더의 설정, 멈추기, 알리기 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `shared-git-restore/intent.md` | 33-43 | 흐름도 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `shared-git-restore/intent.md` | 44-48 | 왜 | `docs/adr/0032`의 "맥락" |
| `shared-git-restore/intent.md` | 49-50 | 이 까닭으로 멈춘 적이 없음 | `docs/wiki/lessons/autonomous-git.md`의 "겪은 일". 원문은 `docs/adr/0032` |
| `shared-git-restore/intent.md` | 51-69 | 바뀌는 승인 기준 둘 | 옮기지 않음: 기준의 글은 이미 바뀌었고 `product/features/split-work-run/acceptance.json`과 `product/features/auto-criteria-first/acceptance.json`에 있음 |
| `shared-git-restore/intent.md` | 70-71 | red 확인이 보지 않는 기준 | `docs/wiki/lessons/autonomous-git.md`의 "시험을 쓸 때" |
| `shared-git-restore/intent.md` | 72-75 | 범위 밖: 리더마다 자기 `.git`, 리더가 없을 때 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기". 앞은 `docs/adr/0032`, 뒤는 `docs/adr/0063`이 바꿈 |
| `shared-git-restore/intent.md` | 76-79 | 범위 밖: 단계 도중에 견주기, 세션의 로그인, `main.mjs` | `docs/wiki/architecture/autonomous-parallel.md`의 "확인하지 않은 것과 남은 틈", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `shared-git-restore/intent.md` | 80-83 | 용어 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `shared-git-restore/intent.md` | 84-92 | 결정 여섯(사람) | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기". 원문은 `docs/adr/0032` |
| `shared-git-restore/intent.md` | 93-97 | AI가 정한 것: 파일 이름, 횟수, 실행의 끝 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `shared-git-restore/intent.md` | 98-100 | AI가 정한 것: 설치가 켜는 hook, 사람 폴더의 `config.worktree` | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 설치가 켠 hook은 지금 작업 내역에 적음(`docs/adr/0063`) |
| `shared-git-restore/intent.md` | 101-103 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `shared-git-restore/cross-review.md` | 1-12 | 첫 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `shared-git-restore/cross-review.md` | 13-16 | 첫 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `shared-git-restore/cross-review.md` | 17-22 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-restore/cross-review.md` | 23-23 | 재개 거절을 없애면 안 되는 까닭 | `docs/adr/0032`의 "결정" |
| `shared-git-restore/cross-review.md` | 24-26 | 처음 안(리더마다 자기 `.git`)의 지적 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기". 버린 까닭은 `docs/adr/0032`의 "선택지" |
| `shared-git-restore/cross-review.md` | 27-27 | 리베이스에 제한 시간이 없음(고치지 않음) | `docs/wiki/architecture/autonomous-parallel.md`의 "확인하지 않은 것과 남은 틈" |
| `shared-git-restore/cross-review.md` | 28-31 | 기준의 글, 테스트 수, 이미 통과하는 기준 | 옮기지 않음: 그 기획의 기준을 고친 기록임. 기준은 `product/features/shared-git-restore/acceptance.json`에 남음 |
| `shared-git-restore/cross-review.md` | 32-35 | 되돌리기 전의 값, 삭제 명령, Claude 기억, 결정 기록 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 결정 기록은 `docs/adr/0032` |
| `shared-git-restore/cross-review.md` | 36-41 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-restore/cross-review.md` | 42-44 | 되돌리고 계속, 미루기 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `shared-git-restore/cross-review.md` | 45-55 | 둘째 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `shared-git-restore/cross-review.md` | 56-59 | 둘째 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `shared-git-restore/cross-review.md` | 60-65 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-restore/cross-review.md` | 66-67 | sparse-checkout, 원래 있던 추적 값 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/lessons/autonomous-git.md`의 "겪은 일" |
| `shared-git-restore/cross-review.md` | 68-69 | 깨진 설정, 되돌리는 git과 hook | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/lessons/autonomous-git.md`의 "이 코드를 고칠 때", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `shared-git-restore/cross-review.md` | 70-73 | 시작 때 값, 잠긴 설정, 어느 파일인지, 표시 파일의 글자 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`". 표시는 `docs/adr/0032`의 "선택지" |
| `shared-git-restore/cross-review.md` | 74-74 | `files`에 빠진 것 | 옮기지 않음: 그 기획의 파일 목록을 고친 기록임 |
| `shared-git-restore/cross-review.md` | 75-75 | 바뀌는 기준은 red 확인이 없음 | `docs/wiki/lessons/autonomous-git.md`의 "시험을 쓸 때" |
| `shared-git-restore/cross-review.md` | 76-79 | 바뀐 동안의 커밋, 값 보관, 보고서의 횟수 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `shared-git-restore/cross-review.md` | 80-85 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-restore/cross-review.md` | 86-88 | 설정만 되돌리기, 미루기 | `docs/wiki/decisions/autonomous-git.md`의 "바뀐 설정 되돌리기" |
| `shared-git-restore/cross-review.md` | 89-99 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `shared-git-restore/cross-review.md` | 100-103 | 코드 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `shared-git-restore/cross-review.md` | 104-109 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-restore/cross-review.md` | 110-112 | 사이에 바뀐 값, 상위 폴더의 저장소, 설치와 겹침 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/lessons/autonomous-git.md`의 "겪은 일", "이 코드를 고칠 때" |
| `shared-git-restore/cross-review.md` | 113-117 | 브랜치 밖의 커밋, 값이 없는 설정, 순서, 보고서의 때 | `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`", `docs/wiki/lessons/autonomous-git.md`의 "겪은 일" |
| `shared-git-restore/cross-review.md` | 118-123 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-restore/cross-review.md` | 124-125 | 파일 원문을 한 번에 바꾸기 | `docs/adr/0032`의 "선택지" |
| `shared-git-state/intent.md` | 1-9 | 제목, 상태, 계기, 공개 저장소의 글 | `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기". 원문은 `docs/adr/0023` |
| `shared-git-state/intent.md` | 10-14 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소". 기준은 `product/features/shared-git-state/acceptance.json`에 남음 |
| `shared-git-state/intent.md` | 15-20 | 결정표: 막는 방법, 언제, 앞뒤 비교, 만들지 못하면 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소". 원문은 `docs/adr/0023` |
| `shared-git-state/intent.md` | 21-23 | 결정표: 시작 전 확인, 검사 스크립트 둘, 공개 범위 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/intent.md` | 24-27 | 아래 절을 가리키는 두 줄 | 옮기지 않음: 가리키기만 하는 줄임 |
| `shared-git-state/intent.md` | 28-32 | 판정용 저장소, 검사와 검토자의 폴더, 만들지 못할 때 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `shared-git-state/intent.md` | 33-33 | main을 받지 못하면 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "main 읽기와 리베이스", `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/intent.md` | 34-34 | 리더 앞뒤의 비교 | `docs/wiki/architecture/autonomous-judging.md`의 "진짜 커밋 읽기", `docs/wiki/architecture/autonomous-parallel.md`의 "함께 쓰는 `.git`" |
| `shared-git-state/intent.md` | 35-37 | `audit-run`과 `check-secrets` | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰", `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/intent.md` | 38-42 | 왜 | `docs/wiki/lessons/autonomous-git.md`의 "겪은 일". 원문은 `docs/adr/0023` |
| `shared-git-state/intent.md` | 43-44 | 비용: 0.2초, 3.6MB | `docs/wiki/lessons/autonomous-git.md`의 "잰 수" |
| `shared-git-state/intent.md` | 45-48 | 이어서 고칠 것의 설명 | 옮기지 않음: 지적마다 테스트를 더한 그 작업의 절차 기록임 |
| `shared-git-state/intent.md` | 49-51 | 지적: 다른 작업 폴더를 지키기 | `docs/wiki/architecture/autonomous-sessions.md`의 "guard와 실행기" |
| `shared-git-state/intent.md` | 52-53 | 지적: 리베이스의 main, 시작할 때의 main | `docs/wiki/architecture/autonomous-merge-gate.md`의 "main 읽기와 리베이스", `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/intent.md` | 54-54 | 지적: 옛 통신 규칙 | 옮기지 않음: 이미 고친 작은 버그이고 확인은 `scripts/test/shared-git-state.test.mjs`에 있음 |
| `shared-git-state/intent.md` | 55-55 | 지적: 큰 저장소 | `docs/wiki/architecture/autonomous-judging.md`의 "한계와 확인하지 않은 것" |
| `shared-git-state/intent.md` | 56-57 | 지적: `audit-run`이 읽지 못하는 파일 | `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/intent.md` | 58-59 | 예외: origin 없이 이어 가는 재개 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다". 원문은 `docs/adr/0023` |
| `shared-git-state/intent.md` | 60-63 | 범위 밖: 리더의 복제한 저장소, 세션의 로그인 | `docs/adr/0023`의 "선택지", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `shared-git-state/intent.md` | 64-64 | 범위 밖: 사람이 돌리는 리뷰와 검사 | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰" |
| `shared-git-state/intent.md` | 65-66 | 범위 밖: 일부러 찾아가 고치는 코드 | `docs/adr/0063`의 "결과", `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈". 막지 못하는 길의 자세한 말은 옮기지 않음 |
| `shared-git-state/intent.md` | 67-74 | 용어, 결정의 자리 | 옮기지 않음: 없다는 말과 다른 기록을 가리키는 줄뿐임 |
| `shared-git-state/intent.md` | 75-81 | AI가 정한 것: Claude 기억, 옛 git, git-lfs | `docs/wiki/architecture/autonomous-judging.md`의 "한계와 확인하지 않은 것", `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/intent.md` | 82-85 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `shared-git-state/cross-review.md` | 1-10 | 첫 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `shared-git-state/cross-review.md` | 11-14 | 첫 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `shared-git-state/cross-review.md` | 15-20 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-state/cross-review.md` | 21-25 | 홈의 설정, 검사가 바꾼 저장소, 크기, 일부만 받은 저장소, 폴더에 넣을 것 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `shared-git-state/cross-review.md` | 26-29 | 최종 점검, fetch 실패, 보는 파일, 만든 시간 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/architecture/autonomous-merge-gate.md`의 "main 읽기와 리베이스" |
| `shared-git-state/cross-review.md` | 30-32 | 공개 범위, 검사 스크립트 둘 | `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/cross-review.md` | 33-43 | 둘째 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `shared-git-state/cross-review.md` | 44-47 | 둘째 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `shared-git-state/cross-review.md` | 48-53 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-state/cross-review.md` | 54-54 | 공개 글에서 뺀 조건 | `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/cross-review.md` | 55-56 | 검토자의 guard가 폴더를 아는 법, 적용할 곳 | `docs/wiki/architecture/autonomous-sessions.md`의 "guard와 실행기", `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소". 값이 없을 때는 지금 자기 폴더에서 목록을 읽음 |
| `shared-git-state/cross-review.md` | 57-58 | 이 컴퓨터의 main을 읽는 곳, 추적 ref 맞추기 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "main 읽기와 리베이스", "한계", `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" 끝(바뀐 결정: 지금은 추적 ref도 맞춤) |
| `shared-git-state/cross-review.md` | 59-59 | `audit-run`은 읽지 못하면 통과하지 않음 | `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기" |
| `shared-git-state/cross-review.md` | 60-61 | 테스트 이름의 기록, `check`에 커밋 더하기 | 옮기지 않음: 그 작업의 테스트를 적는 법과 하지 않은 작은 제안임 |
| `shared-git-state/cross-review.md` | 62-62 | origin 없는 재개의 예외 | `docs/adr/0023`의 "결정" |
| `shared-git-state/cross-review.md` | 63-65 | 기다리는 시간, 쓰기를 막는 범위, 같은 PR | `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기", `docs/wiki/architecture/autonomous-sessions.md`의 "guard와 실행기" |
| `shared-git-state/cross-review.md` | 66-67 | gitleaks가 없으면 건너뛰는 테스트 | 옮기지 않음: 테스트 하나가 건너뛰는 조건이고 그 테스트에 적혀 있음 |
| `shared-git-state/cross-review.md` | 68-73 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `shared-git-state/cross-review.md` | 74-75 | 운영체제 수준에서 막기 | `docs/wiki/decisions/autonomous-git.md`의 "따로 만든 저장소에서 판정하기"(T-121, T-166) |
| `leader-no-git-login/intent.md` | 1-6 | 제목, 상태, 인터뷰 생략 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스". 원문은 `docs/adr/0041` |
| `leader-no-git-login/intent.md` | 7-11 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기". 기준은 `product/features/leader-no-git-login/acceptance.json`에 남음 |
| `leader-no-git-login/intent.md` | 12-21 | 결정표: 막는 방법, 어디까지, 읽기, 실행기 자신 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기". 원문은 `docs/adr/0041` |
| `leader-no-git-login/intent.md` | 22-26 | 이 컴퓨터 밖, 도우미와 묻기, 마지막에 넣기 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `leader-no-git-login/intent.md` | 27-27 | 그대로인 것 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기"(사람의 다른 git 설정). 원문은 `docs/adr/0041` |
| `leader-no-git-login/intent.md` | 28-29 | 리더와 시작 화면에 알리기 | `docs/wiki/architecture/autonomous-sessions.md`의 "한계", `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙" |
| `leader-no-git-login/intent.md` | 30-38 | 흐름도 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길" |
| `leader-no-git-login/intent.md` | 39-42 | 왜 | `docs/adr/0041`의 "맥락" |
| `leader-no-git-login/intent.md` | 43-44 | 막지 못하는 것, 함께 고칠 문서 | `docs/wiki/architecture/autonomous-sessions.md`의 "한계". 원문은 `docs/adr/0041`의 "결과" |
| `leader-no-git-login/intent.md` | 45-50 | 범위 밖: 격리, git 의존성, 나머지 | `docs/wiki/architecture/autonomous-sessions.md`의 "한계", `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `leader-no-git-login/intent.md` | 51-54 | 용어 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `leader-no-git-login/intent.md` | 55-58 | 결정: 닿는 곳, 누구에게 | `docs/adr/0041`의 "선택지", "결정" |
| `leader-no-git-login/intent.md` | 59-61 | 결정: 재개 때의 확인과 격리는 새 작업으로 | `docs/adr/0041`의 "결정". 앞은 `docs/adr/0063`이 정했고 격리는 T-166에 남음 |
| `leader-no-git-login/intent.md` | 62-68 | AI가 정한 것: 새 설정, `SSH_AUTH_SOCK`, 이 컴퓨터로 하는 push, 코드 자리 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스". 원문은 `docs/adr/0041` |
| `leader-no-git-login/intent.md` | 69-71 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `leader-no-git-login/cross-review.md` | 1-12 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `leader-no-git-login/cross-review.md` | 13-16 | 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `leader-no-git-login/cross-review.md` | 17-22 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `leader-no-git-login/cross-review.md` | 23-24 | 막는 값이 지워짐, 빠진 주소 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", `docs/wiki/lessons/autonomous-git.md`의 "이 코드를 고칠 때". 방법을 바꾼 까닭은 `docs/adr/0041` |
| `leader-no-git-login/cross-review.md` | 25-26 | 사람의 설정과 함께, 헛되이 통과하는 기준 | `docs/wiki/lessons/autonomous-git.md`의 "시험을 쓸 때" |
| `leader-no-git-login/cross-review.md` | 27-28 | 고칠 문서의 이름, 나머지를 새 작업으로 | 옮기지 않음: 그 작업의 절차 기록임. 나눈 작업은 `docs/adr/0041`에 있음 |
| `leader-no-git-login/cross-review.md` | 29-30 | push 주소를 `check`에서 경고(하지 않음) | 옮기지 않음: 바뀐 방법에서는 생기지 않는 경우라 하지 않은 제안임 |
| `session-leftovers/intent.md` | 1-5 | 제목, 상태(승인, 2026-12-27), 종류 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스". 기준은 `product/features/session-leftovers/acceptance.json`에 남음 |
| `session-leftovers/intent.md` | 6-14 | 무엇이 잘못됐나 | `docs/wiki/lessons/autonomous-git.md`의 "겪은 일", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `session-leftovers/intent.md` | 15-20 | 고침 셋 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `session-leftovers/intent.md` | 21-24 | 전에 정한 것과 달라지는 점 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `session-leftovers/intent.md` | 25-28 | 받아들이는 것: 놓칠 수 있는 명령, 다른 공용 서버 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", "확인하지 않은 것과 남은 틈" |
| `session-leftovers/intent.md` | 29-32 | 받아들이는 것: 세션 사이의 서버, 셸을 띄우는 법, 실행기가 죽을 때 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", "확인하지 않은 것과 남은 틈" |
| `session-leftovers/intent.md` | 33-37 | 범위 밖: 사람의 창, Codex의 검토 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기". Codex를 끊는 법은 `docs/wiki/architecture/subscribed-codex.md`의 "자리와 부르기" |
| `session-leftovers/intent.md` | 38-40 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `session-leftovers/cross-review.md` | 1-11 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `session-leftovers/cross-review.md` | 12-15 | 코드 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `session-leftovers/cross-review.md` | 16-21 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `session-leftovers/cross-review.md` | 22-24 | 마지막에 남긴 것, 기록, 공용 데몬 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `session-leftovers/cross-review.md` | 25-25 | 주석이 동작과 다름 | 옮기지 않음: 코드의 주석을 고친 기록임 |
| `session-leftovers/cross-review.md` | 26-26 | 동기 git이 관찰을 막음 | `docs/wiki/architecture/autonomous-sessions.md`의 "확인하지 않은 것과 남은 틈", `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `session-leftovers/cross-review.md` | 27-27 | 번호 재사용의 테스트 | `docs/wiki/lessons/autonomous-git.md`의 "이 코드를 고칠 때" |
| `session-leftovers/cross-review.md` | 28-28 | `groupOf`와 겹침(하지 않음) | 옮기지 않음: 읽는 칸이 달라 하지 않은 작은 정리임 |
| `session-leftovers/cross-review.md` | 29-31 | 데몬을 알아보는 법, 거절된 검토의 기록 | `docs/wiki/lessons/autonomous-git.md`의 "이 코드를 고칠 때", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `session-leftovers/cross-review.md` | 32-33 | `gradlew`가 돌 때 끊기면 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `session-leftovers/cross-review.md` | 34-39 | 처음부터 다시 본 제안의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `session-leftovers/cross-review.md` | 40-41 | `CLAUDE_CODE_SHELL_PREFIX` | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `fetch-advice-in-session/intent.md` | 1-5 | 제목, 종류, 계기 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `fetch-advice-in-session/intent.md` | 6-13 | 한 장 요약 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기". 기준은 `product/features/fetch-advice-in-session/acceptance.json`에 남음 |
| `fetch-advice-in-session/intent.md` | 14-17 | 무엇: 글의 뒷부분만 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기". 막는 것은 `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것" |
| `fetch-advice-in-session/intent.md` | 18-21 | 왜 | `docs/wiki/lessons/autonomous-git.md`의 "겪은 일" |
| `fetch-advice-in-session/intent.md` | 22-24 | 범위 밖: 무엇을 막는지 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `fetch-advice-in-session/intent.md` | 25-27 | 범위 밖: 업데이트 worktree의 글, 사람에게 보이는 안내 | 옮기지 않음: 바꾸지 않은 글 둘의 이름뿐임 |
| `fetch-advice-in-session/intent.md` | 28-31 | 용어 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `fetch-advice-in-session/intent.md` | 32-39 | 결정 셋 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `fetch-advice-in-session/intent.md` | 40-43 | AI가 정한 것: 글은 영어 | 옮기지 않음: guard의 다른 글과 같다는 말뿐임 |
| `fetch-advice-in-session/intent.md` | 44-46 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고만 적은 절임 |
| `fetch-advice-in-session/questions.md` | 1-6 | 배경 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `fetch-advice-in-session/questions.md` | 7-9 | 물음 셋과 선택지 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스" |
| `fetch-advice-in-session/cross-review.md` | 1-12 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `fetch-advice-in-session/cross-review.md` | 13-16 | 기획 검토의 의견 | 옮기지 않음: 글이 없다는 말뿐임 |
| `fetch-advice-in-session/cross-review.md` | 17-22 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `fetch-advice-in-session/cross-review.md` | 23-24 | 부탁할 사람이 없음, 다음에 할 일 | `docs/wiki/decisions/autonomous-git.md`의 "세션의 git과 프로세스", `docs/wiki/lessons/autonomous-git.md`의 "이 코드를 고칠 때" |
| `fetch-advice-in-session/cross-review.md` | 25-27 | 비어 있던 결정표, 환경 변수를 지우는 단계 | 옮기지 않음: 그 기획의 글을 고친 기록임. 기준은 `product/features/fetch-advice-in-session/acceptance.json`에 남음 |
