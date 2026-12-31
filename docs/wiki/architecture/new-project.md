---
description: scripts/pmx-init이 새 프로젝트를 만드는 법: 설정 화면의 질문 차례와 움직임, 답 파일, 만드는 파일, 첫 커밋과 거기 쓰는 git 이름
paths:
  - scripts/lib/install/answers.mjs
  - scripts/lib/install/wizard.mjs
  - scripts/lib/install/cli.mjs
  - scripts/lib/install/install.mjs
  - scripts/lib/install/screen/frame.mjs
  - scripts/lib/install/screen/text.mjs
---
# 새 프로젝트 만들기 (`scripts/pmx-init`)

사람은 터미널의 설정 화면에서 고르고, AI(`/pmx-start`)와 CI는 답 파일을 준다. 같은 답은 늘 같은 프로젝트를 만든다. 있는 프로젝트에 붙이는 길은 [기존 프로젝트 연결](adopt.md)이다.

```mermaid
flowchart LR
  W["설정 화면 (사람, 터미널)"] --> N["normalize: 답 검사"]
  F["답 파일 --answers, --out"] --> N
  N --> C["폴더와 git 이름 확인"] --> P["projectFiles: 파일 계획"] --> G["쓰기, 첫 커밋, hook 켜기"]
  G --> H["안내: scripts/pmx-config github, 다음에 할 일"]
```

## 파일이 맡는 일

| 파일 (`scripts/lib/install/`) | 맡는 일 |
|---|---|
| `answers.mjs` | `QUESTIONS`: 질문의 키, 기본값, 고를 수 있는 값, 나오는 조건. 설정 화면과 `/pmx-start`가 함께 쓰는 한 기준. `normalize`가 답을 검사함 |
| `wizard.mjs` | 묻는 차례와 뒤로 가기, 마지막 확인. 추천도 여기서 정함 |
| `screen/text.mjs`, `screen/frame.mjs` | 화면의 글(ko, en, zh)과 폴더 그림, 그리기. 키 입력은 저장소에 둔 `@clack/core` 사본이 맡음([0026](../../adr/0026-wizard-screen-tool-kept-as-copy.md)) |
| `install.mjs` | 어느 파일이 어디로 어떻게 바뀌어 가는지, 폴더와 이름 확인, 첫 커밋 |

## 설정 화면

묻는 차례: 문서 언어, 이름, 규모, 구성, 서버 스택, 화면 스택, 서버의 폴더 구조, Kotlin 패키지, 서버 환경, AI가 어디까지 하나, 되풀이된 실수를 검사로 바로 넣을지, GitHub 주인, 프로젝트를 모아 둘 폴더(처음 한 번), 만들 폴더.

- 질문마다 몇 번째인지, 앞에서 고른 답, 선택지, 커서가 있는 것의 설명이 함께 보인다. 첫 질문(문서 언어)에서 고른 언어로 화면의 글도 바뀐다. 그 전에는 터미널의 언어이고, 한국어·영어·중국어가 아니면 영어다.
- 구성(`SHAPES`)이 필요 없는 스택 질문을 없앤다. 풀스택은 "준비 중"이라 보이기만 하고 고를 수 없다.
- 규모는 추천에만 쓰고 저장하지 않는다. 구성은 지금 모두 "화면과 서버 따로"를 추천한다(작음은 풀스택이 열리면 그것). 폴더 구조는 작음 `layered`, 중간 `feature-layered`, 큼 `hexagonal`이다.
- "AI가 어디까지"는 git 질문을 대신한다([맡기는 단계](ai-level.md)). "직접 정하기"를 고르면 `fast`, `team`, `custom` 질문이 이어진다.
- 디자인은 묻지 않는다. 화면이 있으면 캔버스, 없으면 없음이고 마지막 화면에 보인다. 답 파일에는 적을 수 있다.
- 스택을 고르는 자리와 폴더 구조 질문에는 커서가 있는 것의 폴더 그림이 보인다. 구조가 하나뿐인 스택은 묻지 않고 보여만 준다. 만들어질 맨 위 폴더(`web/`, `backend/`, `design/`)도 묻지 않고 구성 질문에서 보여 준다.
- 모아 둘 폴더는 `~/.config/pmaster/config.json`에 남아 다음부터 묻지 않는다.

| 키나 상황 | 하는 일 |
|---|---|
| ← | 앞 질문으로. 글자를 넣는 칸에서는 비어 있을 때만. 백스페이스로는 가지 않음 |
| Esc, Ctrl+C, Ctrl+D, 입력이 닫힘 | 아무것도 만들지 않고 끝냄 |
| 마지막 확인에서 한 줄을 고름 | 그것만 다시 묻고, 새로 답이 필요해진 것이 있으면 그것도 물은 뒤 돌아옴 |
| 이름을 고침 | 고치지 않은 Kotlin 패키지와 만들 폴더의 이름도 따라 바뀜. 그 폴더를 쓸 수 없으면 다시 물음 |
| 모아 둘 폴더를 고침 | 제안한 그대로 둔 만들 폴더도 함께 옮겨 감. 그 폴더를 쓸 수 없으면 다시 물음 |
| `NO_COLOR` | 색 없이 같은 모양 |

화면은 터미널의 두 번째 화면에 그리고, 오류로 끝나도 원래 화면을 되돌린다. 80x24 창에서 잘리지 않게 목록이 창 안에서 넘어간다. 그 창에 안내까지 모두 보이려면 스택의 폴더 그림은 Next.js 6줄, React + Vite 7줄까지다(영어가 가장 길다).

만든 뒤에는 다른 AI의 검토를 켤지 한 번 묻는다.

## 답 파일

- 모르는 키, 지금 답에 맞지 않는 키(서버가 없는데 `kotlinPackage`), "준비 중"인 값은 거절하고 까닭을 모두 말한다. 적지 않은 키는 기본값이다. `name`과 `githubOwner`는 꼭 있어야 한다.
- 규모와 구성은 답 파일에 없다. 구성은 `backend`나 `frontend`의 `none`으로 나타난다.
- 터미널이 아니거나 AI 세션이면 설정 화면을 거절한다: AI가 어디까지 할지 묻는 화면이기 때문이다. 답 파일로 만드는 길은 열려 있고, 자동 병합은 답 파일로 켤 수 없다.

## 만드는 파일 (`install.mjs`)

- git이 아는 pmaster 파일만 쓴다. 새 파일은 `git add`해야 들어간다. pmaster에 커밋하지 않은 변경이 있으면 그것도 들어가므로 알린다.
- `mapPath`가 파일마다 갈 자리를 정한다(`null`이면 넣지 않음). 폴더 이름이 바뀌는 글(`frontend/`를 `web/`으로)은 `inFolders`, 서비스 이름과 패키지는 `rename`, 답에 따라 빠지는 부분은 CI의 `# pmx-init:` 표시와 문서의 `<!-- if:… -->`가 맡는다.
- compose의 화면 서비스는 `web`, 화면 패키지는 `<이름>-web`이다. 설정에는 `apps`만 적고 `stack`은 적지 않는다([앱 목록](app-list.md)).
- 위키와 결정 기록은 쓰는 규칙(`README.md`)과 목차만 간다. 페이지와 기록은 pmaster 자신의 이야기다. 사용법 문서는 고른 언어 하나만 `docs/pmaster/`에 간다. pmaster의 테스트와 설치 코드는 가지 않는다(`PMASTER_ONLY`).
- 무엇을 넣었는지 `.pmaster/installed.json`에 적는다. 업데이트가 이것으로 견준다.

## 첫 커밋

1. 만들 폴더가 비어 있지 않거나 pmaster 폴더 안이면 멈춘다(`checkOut`).
2. git 이름과 이메일이 없으면 파일을 쓰기 전에 멈춘다(`checkIdentity`). 지금 저장소에만 적힌 값(`local`, `worktree`)은 세지 않는다: 새 프로젝트는 다른 저장소라 쓰지 못한다. 전역 설정, 컴퓨터 설정, 환경 변수는 센다.
3. `main`에 `chore: pmx-init`으로 커밋하고, `dev`에 합치는 답이면 `dev` 브랜치를 만들어 옮겨 간다. 그 뒤 hook을 켠다.
4. GitHub에 올리는 것은 사람이 `scripts/pmx-config github`로 한다([GitHub에 올리기](github-setup.md)). 끝에 이 명령이 나온다.

## 한계와 확인하지 않은 것

- 전역 설정이 `includeIf`로 폴더마다 다른 이름을 주면, 명령을 실행한 폴더와 새 프로젝트의 폴더가 다른 이름을 받을 수 있다.
- `scripts/pmx-init --github`는 옛 길이다. 명령을 보이고 실행할지만 묻는다(`--yes`면 묻지 않음). 비밀 값 검사와 공개·비공개 질문은 `scripts/pmx-config github`에만 있다. AI 세션에서는 거절한다.
- README의 설정 화면 그림은 지금 화면보다 오래됐다. 다시 찍는 도구(`vhs`)가 있는 컴퓨터가 필요하다.

왜 이렇게 했나: [새 프로젝트와 연결에 관한 결정](../decisions/projects.md). 겪은 일: [배운 점](../lessons/projects.md).

원본: 기획서와 진행 기록(커밋 914070dc) `product/features/setup-wizard/`, `product/features/init-identity/`, `product/features/app-folders-new/`, `product/features/stack-structure/`
