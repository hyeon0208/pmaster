---
description: 새 Next.js 프로젝트의 폴더와 파일 이름, 요청이 들어오는 길, lint와 빌드가 막는 것과 보지 못하는 것, 규칙을 고칠 때 볼 곳
paths:
  - templates/frontend/nextjs/eslint.rules.js
  - templates/frontend/nextjs/AGENTS.md
---
# Next.js 프로젝트의 구조와 검사

새 Next.js 프로젝트는 폴더로 화면과 서버를 나누고 파일 이름으로 역할을 말한다. 화면만 만들 때도 같다. 구조가 하나라 묻지 않고, 설정에도 적지 않는다. 자세한 쓰는 법과 공식 문서의 출처는 [참고 문서](<../../reference-code/frontend/nextjs/[CONTEXT]_guidelines.md>)에 있다.

| 자리 (`src/`) | 두는 것 |
|---|---|
| `app/` | 들어오는 곳: 페이지와 `api/…/route.ts`. 규칙과 화면 조각은 두지 않음 |
| `components/<기능>/`, `components/ui/` | 화면 |
| `server/<기능>/` | `*-actions.ts`(우리 화면의 요청), `*-service.ts`(규칙과 권한), `*-repository.ts`(데이터베이스) |
| `server/db`, `server/auth`, `server/integrations` | 여러 기능이 함께 쓰는 서버 코드 |
| `schemas/` | 화면과 서버가 함께 쓰는 입력 규칙과 타입. 모양만 보고, 권한은 서비스가 봄 |
| `lib/`, `lib/browser/` | 작은 도구, 브라우저 기능 감싸기(`import 'client-only'`로 시작: 서버가 쓰면 빌드가 실패함) |
| `test/` | 시험 준비와 도우미. 구조 검사를 받지 않음 |

## 들어오는 길

```mermaid
flowchart LR
  P["page.tsx: 처음 열 때 읽기"] --> S["*-service.ts: 규칙과 권한"]
  A["*-actions.ts: 우리 화면의 등록, 수정, 삭제"] --> S
  R["route.ts: 다시 읽기, 내려받기, 외부 호출"] --> S
  S --> D["*-repository.ts"] --> B["server/db"]
  S --> I["server/integrations"]
```

- 모두 서비스를 거친다. `route.ts`는 우리 화면과 외부를 가리지 않는 컨트롤러다. 우리 화면의 등록, 수정, 삭제는 액션이 기본이고, 외부에서도 쓰면 `route.ts`를 더해 같은 서비스를 부른다. 이것은 Next.js의 규칙이 아니라 우리 관례다.
- `route.ts`와 액션은 둘 다 화면을 거치지 않고 부를 수 있다. 둘 다 입력을 확인하고, 권한은 서비스가 확인한다.
- 데이터를 읽는 비동기 부분은 `page.tsx`에 작게 두고 `components`에는 값만 준다. 비동기 Server Component는 Vitest로 시험할 수 없다.

## 막는 것 (`eslint.rules.js`)

| 규칙 | 검사 |
|---|---|
| `components`는 `server`에서 `*-actions.ts`만 가져옴 | `boundariesConfig` |
| `app`과 `src` 바로 아래 파일(`proxy.ts`)은 서비스, 액션, `server/auth`만 | `boundariesConfig` |
| 액션은 `server`에서 서비스, 다른 액션, `server/auth`만 | `boundariesConfig` |
| 레포지토리는 같은 기능의 서비스만 부름 | `boundariesConfig` |
| `server/db`는 레포지토리, `server/auth`, `server/db` 자신만. `server/auth` 안의 액션과 서비스도 안 됨 | `boundariesConfig` |
| `schemas`는 `lib`와 다른 `schemas`만, `lib`는 `lib`만 가져옴 | `boundariesConfig` |
| `server`의 파일은 `import 'server-only'`로 시작하고, `'use server'`는 `*-actions.ts`에만 있고 거기에는 꼭 있음 | `serverFiles` |
| 정해진 폴더 밖(`src/utils`)에 코드를 두지 않음 | `knownFolders` |

- 타입만 가져오기, `import()`, 다시 내보내기, 같은 폴더의 파일도 같은 규칙을 받는다. JavaScript 파일도 같다. 역할은 폴더 깊이가 아니라 파일 이름 끝으로 본다.
- 그림, CSS, JSON 같은 파일은 어디서나 가져올 수 있다. 다만 `server` 안에 있으면 그것도 위의 규칙을 받는다. 테스트 파일은 검사하지 않는 대신, 테스트 파일을 가져오는 것을 막는다.
- **마지막에 맞은 정책이 이긴다.** 이름으로 여는 규칙 뒤에 `server/db`를 막는 규칙이 온다. 차례를 바꾸면 뜻이 바뀐다.
- 실패 글은 무엇을 대신 부를지 말한다. 따라 했을 때 다른 규칙에 걸리지 않는지 본다.
- lint와 빌드는 서로를 대신하지 못한다. `server-only`는 브라우저에서 도는 화면(`'use client'`)만 막는다. 표시가 없는 화면이 서비스를 가져오면 빌드는 통과하고 lint가 막는다.
- 가져오기와 폴더 규칙은 `eslint-rules.test.ts`가 `eslint-fixtures/`로 시험한다. `serverFiles`는 pmaster의 `scripts/test/stack-structure.test.mjs`가 시험한다. `eslint.config.mjs`와 시험이 같은 규칙을 쓴다.

## 보지 못하는 것 (검토에서 봄)

- 서비스가 권한을 정말 확인하는지. lint는 무엇을 가져오는지만 본다.
- `server/auth`의 파일이 데이터베이스 연결이나 레포지토리 함수를 다시 내보내는지. 거기에는 로그인과 세션 코드만 둔다.
- 데이터베이스 패키지를 직접 가져오는 것. 도구를 정하지 않아 이름을 모른다.
- 기능 이름이 `components`와 `server`에서 같은지. 한쪽만 있는 기능도 있다.

## 고칠 때

- 규칙을 고치면 틀의 `AGENTS.md`의 표, 참고 문서의 검사 목록, 견본과 시험을 함께 고친다.
- 참고 문서의 `server` 쪽에는 Next.js의 규칙과 출처만 둔다. 우리 폴더 이름은 첫 문서에만 둔다: 연결한 프로젝트에는 `server` 쪽 규칙이 옮겨 가는데, 그 앱의 폴더는 다르다([연결](adopt.md)).
- 이미 있는 프로젝트의 폴더, 검사, 참고 문서는 업데이트가 바꾸지 않는다. 그래서 스킬에는 자리 이름 대신 "그 스택의 참고 문서가 말하는 파일"이라고 적는다.
- Next.js 앱에서는 `fe-feat`와 `be-feat`가 프론트엔드, 보안, 백엔드 지침을 늘 함께 읽는다([0028](../../adr/0028-nextjs-reads-every-guide.md)).

## 아직 없는 것

데이터베이스 도구, 두 기능을 한꺼번에 저장하는 방법, 입력 검사 라이브러리는 정하지 않았다. 그래서 새 프로젝트에는 액션과 레포지토리 파일이 없고 참고 문서의 예시로만 있다. 서비스가 트랜잭션을 열어야 하면 서비스 전체가 아니라 그 일만 하는 파일 하나에 `server/db`를 연다.

왜: [0040](../../adr/0040-nextjs-screens-and-server-apart.md)(구조), [0059](../../adr/0059-nextjs-database-only-through-repositories.md)(데이터베이스와 액션). 그 밖은 [결정](../decisions/projects.md), 겪은 일은 [배운 점](../lessons/projects.md).

원본: 기획서, 검토 기록과 진행 기록(커밋 914070dc) `product/features/stack-structure/`, `product/features/actions-through-service/`, `product/features/nextjs-adopt/`
