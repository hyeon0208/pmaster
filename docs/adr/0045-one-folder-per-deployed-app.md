---
description: Read when you wonder why a new project's folders are named after their role (web/, mobile/, backend/), why a web-only project keeps its server inside web/, or why apps are a list in workflow.config.json, or want to add a stack or platform.
---
# 0045 따로 배포하는 앱마다 역할 이름의 폴더 하나를 두고, 설정에 앱 목록으로 적는다

- 날짜: 2026-12-26
- Status: accepted by hyeonjun
- 작업: TASKS.md T-188(앱 목록과 `web/`), T-108(풀스택), T-189와 T-190(모바일). 아직 구현하지 않음

## 맥락

지금 새 프로젝트의 자리는 `backend/`와 `frontend/` 둘이고, 설정도 `stack.backend`와 `stack.frontend` 두 칸이다. 그래서 화면과 서버가 한 앱인 풀스택은 넣을 자리의 이름이 맞지 않고, 웹과 모바일을 함께 만들면 적을 칸이 없다. 연결한 프로젝트는 앱이 저장소 루트나 `apps/web`에 있어도 화면 작업의 지침(`fe-feat`)이 `frontend/`를 가리킨다.

사용자가 정한 기준: 1인 개발에 맞고, 누구나 쉽게 쓰고, 지금 있는 스택만 가정하지 않는다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 풀스택도 `frontend/`에 | 고칠 것이 가장 적음 | 서버가 든 폴더의 이름이 화면. 앱이 셋이면 적을 칸이 없음 |
| 모두 `app/`에 | 가장 쉬운 단어 | Next.js의 주소 폴더 `app/`과 겹침(`app/src/app/`). 웹과 모바일이 함께 있으면 어느 쪽인지 모름 |
| 서버는 언제나 `backend/`로 분리 | 규칙이 가장 단순 | 웹만 만드는 혼자인 사람도 처음부터 두 개를 배포하고 관리함 |
| 역할 이름의 폴더와 앱 목록 | 스택과 플랫폼이 늘어도 규칙이 그대로 | 설정과 그것을 읽는 스킬, 검사를 한 번 고쳐야 함 |

## 결정

역할 이름의 폴더와 앱 목록으로 한다.

1. 따로 배포하는 것마다 폴더 하나를 둔다. 이름은 기술이 아니라 역할이다: `web/`, `mobile/`, `backend/`. 필요해지면 `desktop/`, `admin/`, `worker/`처럼 더한다. iPhone과 Android를 코드 하나로 만들면 `mobile/` 하나이고, 따로 만들 때만 `ios/`와 `android/`다.
2. 서버는 `backend/`가 기본이다. 화면이 웹 하나뿐이고 그 스택이 서버까지 맡을 수 있을 때만 `web/`에 함께 둔다.
3. 이미 있는 것은 옮기지 않는다. 웹 하나로 시작한 프로젝트에 모바일을 더하면 서버는 `web/`에 남고 앱이 그 API를 부른다. 연결한 프로젝트와 이미 만든 프로젝트의 폴더도 그대로다.

사용자에게는 폴더를 묻지 않고 무엇을 만드는지를 묻는다. 폴더는 pmaster가 정해 보여 준다.

앱의 위치와 역할은 `workflow.config.json`에 목록으로 남긴다. 스킬과 검사는 폴더 이름을 짐작하지 않고 이 목록을 읽는다.

```json
"apps": [
  { "path": "web", "stack": "nextjs", "roles": ["screen"] },
  { "path": "mobile", "stack": "expo", "roles": ["screen"] },
  { "path": "backend", "stack": "spring-boot", "roles": ["server"] }
]
```

풀스택 웹은 한 줄에 `"roles": ["screen", "server"]`로 적는다. 스택은 틀, 참고 문서, 검사와 함께 "서버까지 맡을 수 있는가"를 등록하고, 2번 규칙은 스택의 이름이 아니라 이 값을 본다. 위의 `expo`는 예시이고 모바일 기술은 T-189에서 사람이 정한다.

## 결과

- 앱 목록이 없는 프로젝트를 위해 `stack.backend`와 `stack.frontend`도 계속 읽는다.
- 필드의 자세한 모양은 T-188의 기획에서 승인받는다. 프로젝트마다 남는 설정이라 나중에 바꾸는 비용이 크다.
- 스택과 플랫폼은 필요할 때 하나씩 더한다. 이 기록이 데스크톱이나 다른 스택을 만들겠다는 뜻은 아니다.
- 여러 앱이 함께 쓰는 코드의 폴더(`packages/`)는 그런 코드가 생길 때 만든다.
- 모바일 앱은 사용자가 업데이트하지 않으면 옛 버전이 계속 쓰인다. 모바일이 있는 프로젝트에는 옛 앱이 쓰는 API를 깨지 않는 규칙이 필요하다(T-190).
