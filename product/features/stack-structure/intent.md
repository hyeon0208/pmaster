# 고른 기술 스택에 맞는 폴더 구조(stack-structure) intent

- 상태: 기획 승인(hyeonjun, 2026-12-25). T-150에서 구현한다.

## 한 장 요약
- 무엇·누구: 새 Next.js 프로젝트를 만든 사람이 폴더와 파일 이름만 보고 화면 코드와 서버 코드를 구분하고, 한 기능의 파일을 찾고, 파일마다 무엇을 맡는지 안다. 설치할 때는 고른 스택의 폴더 구조를 미리 본다.
- 성공 기준:
  1. 새 Next.js 프로젝트가 새 구조로 만들어지고 검사, 테스트, 빌드가 통과한다. `features`, `platform`, `shared` 폴더가 없다.
  2. 화면이 서버 안쪽 코드를 가져오거나, 서비스가 아닌 파일이 레포지토리를 부르거나, `app`이 레포지토리나 `server/db`를 부르면 자동 검사가 실패한다.
  3. 브라우저에서 도는 화면 코드(`'use client'`)가 서버 안쪽 파일을 가져오면 빌드도 실패한다.
  4. Next.js 참고 문서가 새 구조를 설명하고, 공식 규칙과 우리가 고른 관례를 나눠 적는다.
  5. 설치 화면과 `pmx-start`가 고른 스택의 구조를 보여 준다. 구조가 하나뿐이면 묻지 않는다.
  6. React + Vite의 `platform`이 `integrations`로 바뀐다. 나머지는 그대로다.
  7. 이미 있는 프로젝트는 업데이트를 받아도 폴더, 이름, 구조 검사가 그대로다.
- 결정표:

  | 항목 | 결정 | 근거 |
  |---|---|---|
  | Next.js 구조 | 화면은 `components/<기능>`, 서버는 `server/<기능>`, 주소는 `app` | 사용자가 고름 2026-12-25 |
  | Next.js 구조의 수 | 하나. 묻지 않고 보여 줌 | 사용자 결정 2026-12-25 |
  | 자동 검사 | 세 가지(아래 "자동 검사") | 사용자 결정 2026-12-25 |
  | React + Vite | `platform` 이름만 `integrations`로 | 사용자 결정 2026-12-25 |
  | 이미 있는 프로젝트 | 바꾸지 않음 | 사용자 결정 2026-12-25 |
  | 릴리스 | v2.1.0에 넣음 | 사용자 결정 2026-12-25 |
- AI가 혼자 정한 것: 12개 (아래 절)
- ⚠ 되돌리기 어려운 결정: 1개 (아래 절)

인터뷰 생략: 사용자가 대화에서 문제, 원하는 모습, 구조, 범위를 직접 말함(2026-12-25).

## 무엇

### Next.js의 새 구조

```text
src/app/                      들어오는 곳. (app)/orders/page.tsx, api/orders/route.ts
src/components/orders/        주문 화면: order-list.tsx, order-form.tsx
src/components/ui/            함께 쓰는 버튼, 모달
src/server/orders/            order-actions.ts, order-service.ts, order-repository.ts
src/server/db/ auth/ integrations/   여러 기능이 함께 쓰는 서버 코드
src/schemas/order-schema.ts   입력 규칙과 타입. 화면과 서버가 함께 씀
src/lib/                      날짜 표시 같은 작은 도구
```

| 파일 | 맡는 일 | 이름 |
|---|---|---|
| `app/api/orders/route.ts` | 주소로 들어온 요청을 받는 컨트롤러 | 함수 `GET`, `POST` (Next.js가 정함) |
| `order-actions.ts` | 우리 화면의 등록, 수정, 삭제 요청을 받음 | 함수 `placeOrderAction` |
| `order-service.ts` | 규칙과 권한 확인 | 함수 `placeOrder` |
| `order-repository.ts` | DB에서 읽고 저장 | 함수 `findOrderById` |
| `order-list.tsx` | 화면 | 컴포넌트 `OrderList` |

- 기능 이름은 `components`와 `server`에서 똑같이 쓴다. 파일 이름은 소문자와 `-`로 쓴다.

**들어오는 곳** (hyeonjun, 2026-12-25)

| 상황 | 들어오는 곳 |
|---|---|
| 우리 화면이 브라우저에서 데이터를 다시 읽을 때(자동 완성, 더 보기) | `app/api/orders/route.ts` |
| 파일 내려받기처럼 응답을 직접 다뤄야 할 때 | `app/api/…/route.ts` |
| 모바일 앱, 결제사 알림 같은 외부 호출 | `app/api/…/route.ts` |
| 우리 화면의 등록, 수정, 삭제 | `order-actions.ts` (기본) |
| 페이지를 처음 열 때의 조회 | `page.tsx`가 서비스를 바로 부름. `route.ts`를 거치지 않음 |

- 모두 서비스를 거쳐 레포지토리로 간다. `route.ts`는 내부와 외부를 가리지 않는 컨트롤러이고, 규칙을 쓰지 않고 서비스를 부른다.
- 등록, 수정, 삭제도 `route.ts`로 만들 수 있다. 한 기능을 두 방식으로 만들지 않도록 우리 화면은 액션을 기본으로 하고, 외부에서도 쓰면 `route.ts`를 만들어 같은 서비스를 부른다. 이것은 Next.js 규칙이 아니라 우리 관례다.
- `route.ts`와 액션은 둘 다 외부에서 부를 수 있다. 두 곳 모두 입력값을 확인하고, 권한은 서비스가 확인한다.

### 자동 검사
1. `components`가 `server`에서 가져올 수 있는 것은 `*-actions.ts`뿐이다. 타입만 가져오는 것도 막는다.
2. 레포지토리는 같은 기능의 서비스만 부른다. 다른 기능의 것이 필요하면 그 기능의 서비스를 부른다.
3. `app`은 레포지토리나 `server/db`를 직접 부르지 않는다.

여기에 `server` 파일은 `import 'server-only'`로 시작해 빌드에서도 막는다. `'use server'` 파일도 같다. 공식 문서가 둘을 함께 써도 된다고 적고 있고, 실제로 빌드해 확인했다.

빌드가 막는 것은 브라우저에서 도는 화면(`'use client'`)뿐이다. `'use client'`가 없는 화면이 서비스를 가져오면 빌드는 통과하므로, 그것은 검사 1이 막는다. 둘은 서로를 대신하지 못한다.

### 공식 규칙과 우리가 고른 관례

출처는 설치된 Next.js 16.4.6의 문서(`node_modules/next/dist/docs/01-app/`)이고 같은 글이 `https://nextjs.org/docs/app/`에 있다. 2026-12-25에 확인했다.

**Next.js가 정한 것**

| 규칙 | 출처 |
|---|---|
| `page`, `layout`, `route` 같은 파일 이름과 `(app)` 같은 묶음 폴더 | getting-started/project-structure |
| `proxy.ts`, `instrumentation.ts`는 `src` 안, `app` 옆에 둠 | getting-started/proxy, guides/instrumentation |
| `server-only` 파일을 화면 코드가 가져오면 빌드가 실패함. 패키지를 따로 설치하지 않아도 됨 | getting-started/server-and-client-components |
| `'use server'` 파일에도 `server-only`를 쓸 수 있음 | guides/data-security |
| Server Action은 한 사람당 한 번에 하나씩 실행되고, 바꾸는 일에 쓰는 것 | guides/server-actions, guides/backend-for-frontend |
| 비동기 Server Component는 Vitest로 시험할 수 없음 | guides/testing/vitest |

**Next.js가 권하는 것**

| 권장 | 우리 구조에서 |
|---|---|
| 서버 코드를 한 층에 모으고 거기서 권한을 확인하며 필요한 값만 돌려줌(Data Access Layer, 새 프로젝트에 권장) | `*-service.ts`가 맡음 |
| 데이터를 읽는 방법을 하나로 정하고 섞지 않음 | 읽기는 서비스 하나로 |
| Server Component는 자기 앱의 Route Handler를 부르지 않고 원본에서 바로 읽음 | `page.tsx`가 서비스를 바로 부름 |
| 여러 파일을 다시 내보내는 파일(barrel)을 피하고 파일에서 바로 가져옴 | `index.ts`를 두지 않음 |

**우리가 고른 관례** (공식 문서는 폴더를 어떻게 나눌지 정하지 않는다: "Next.js is unopinionated about how you organize and colocate your project files")
- `app`에는 들어오는 곳만 두고 규칙과 화면 조각을 두지 않는 것. 공식 문서의 세 가지 예시 가운데 하나("Store project files outside of `app`")와 같다.
- `components`, `server`, `schemas`, `lib`라는 이름과 기능별로 나누는 것
- `-actions`, `-service`, `-repository`로 끝나는 파일 이름, 소문자와 `-`, `Action`으로 끝나는 함수 이름
- 위 자동 검사 세 가지
- 우리 화면의 등록, 수정, 삭제는 액션으로 하는 것. Next.js는 `route.ts`로 하는 것도 막지 않는다

### 막히는 점과 추천

B 구조로 견본을 만들어 빌드, 검사, 테스트를 돌려 보고 정했다. 모두 구조의 모양은 그대로다.

| 막히는 점 | 추천 | 이유 |
|---|---|---|
| 데이터를 읽는 비동기 화면을 `components`에 두면 서비스를 불러야 해서 검사 1에 걸림 | 읽는 함수는 `page.tsx` 안에 작게 두고 `<Suspense>`로 감쌈. `components`는 받은 값만 그림 | 화면 코드가 서버를 모르게 되고, 시험할 수 없는 비동기 부분이 `app`에만 남음 |
| Spring 같은 별도 API 서버를 부르는 `shared/api/client.ts`의 자리 | `server/integrations/api-client.ts`. `server/health/health-service.ts`가 이것을 바로 부름. DB가 없으면 레포지토리 파일을 만들지 않음 | 주소와 열쇠를 아는 코드라 서버에만 있어야 함 |
| 자동으로 만드는 타입 `shared/api/schema.d.ts`의 자리 | `schemas/api-schema.d.ts`. 화면이 쓸 이름은 `schemas/health-schema.ts`처럼 기능별 파일에서 내보냄 | 화면은 서버에서 타입도 가져올 수 없으므로 함께 쓰는 자리에 있어야 함 |
| 브라우저 기능 감싸기(`platform`)의 자리 | `lib/browser/`. 파일은 `import 'client-only'`로 시작 | 화면만 쓰는 작은 도구라 `lib`에 맞고, 서버가 쓰면 빌드가 실패함 |
| `schemas`를 서버가 쓰는 방향 | `app`, `components`, `server`가 모두 `schemas`를 쓰고, `schemas`는 `lib`만 씀. 모양만 검사하고 권한은 서비스가 확인 | 한쪽으로만 흐르고, 화면에서 한 검사를 서버가 다시 할 수 있음 |
| 기능마다 `index.ts`로만 공개하던 규칙 | 없앰. 파일에서 바로 가져옴 | 서비스와 액션을 한 `index.ts`로 내보내면 화면이 액션만 써도 빌드가 실패함(확인함). 무엇이 공개인지는 파일 이름 끝이 말함 |

### 설치 화면
- 화면 스택을 고르는 자리에서 커서가 있는 스택의 폴더 그림을 오른쪽에 보여 준다. 질문을 더하지 않는다. 가장 작은 창(80x24)에서 실험 중 안내와 디자인 안내까지 모두 보이려면 Next.js 그림은 6줄, React + Vite 그림은 7줄까지다(영어가 가장 길다).
- Spring의 구조 질문은 그대로다(고를 수 있는 것이 앞으로 셋이 됨).
- `pmx-start`도 같은 그림을 보여 주고, 구조가 하나인 스택에서는 묻지 않는다.

### React + Vite
- `src/platform`을 `src/integrations`로 바꾼다. 참고 문서, 검사 규칙과 그 시험, `frontend/AGENTS.md`, 예시 프로젝트가 함께 바뀐다. 이 폴더에 실제 코드는 아직 없다.

## 왜
- 지금 Next.js 틀은 React + Vite의 층(`features`, `platform`, `shared`)을 그대로 옮긴 것이라 서버 코드의 자리가 없다. 서버 코드가 생기면 `app/api`와 `features`로 흩어지고, 파일 이름만으로는 역할을 알 수 없다.
- 사용자의 말(2026-12-25): "중요한건 서버 코드와 프론트엔드 코드를 구분하기 쉽고 각 기능들을 모아볼 수 있고 그 기능 안에서의 파일들이 어떤 역할들을 하는지 직관적으로 이해할 수 있엇으면 해."

## 범위 밖
- 풀스택 프로젝트 생성과 DB 도구(T-108, T-109). 그래서 새 프로젝트 틀에는 액션과 레포지토리 파일이 아직 없고, 참고 문서의 예시로만 있다.
- Spring의 다른 두 구조(T-103, T-104). 지금 Spring 구조도 그대로다.
- 이미 있는 프로젝트의 폴더, 이름, 검사 바꾸기. 옮겨 주는 도구도 만들지 않는다.
- 입력 검사 라이브러리 넣기

## 용어
| 용어 | 코드 이름 | 쉬운 설명 |
|---|---|---|

없음. 구조에 나오는 이름은 폴더와 파일 이름이고, 서비스에서 쓰는 말이 아니다.

## 결정
- 새 구조는 Next.js의 화면 전용 프로젝트에도 똑같이 쓴다. 서버 코드가 늘어도 폴더를 옮기지 않는다.
- Next.js의 구조는 하나이므로 `workflow.config.json`에 값을 두지 않는다. `stack.structure`는 T-103이 Spring에 쓴다.
- 참고 문서의 하위 폴더는 `app`, `components`, `server`, `schemas`, `lib`가 된다. `features`, `platform`, `shared` 문서의 내용은 새 자리로 옮긴다.
- `server` 문서에는 Next.js의 규칙과 출처만 두고, 우리 폴더와 파일 이름은 첫 문서에 둔다. 연결한 프로젝트의 참고 문서는 `pmx-adopt`가 `server` 문서의 규칙을 옮겨 쓰므로, 우리 관례가 남의 프로젝트에 섞이지 않게 한다.
- `server` 문서의 예시가 쓰는 `@/data/orders`는 새 자리(`@/server/orders/order-service`)로 바꾸고, 연결한 앱은 자기 구조를 지킨다고 적는다.
- 이미 있는 프로젝트: 업데이트는 `frontend/`와 `docs/reference-code/`를 건드리지 않는다(`install.mjs`의 `OWNED`). 하지만 `fe-feat` 스킬은 새 것으로 바뀌는데 거기에 `src/shared/api/schema.d.ts`가 적혀 있다. 자리 이름 대신 "그 스택의 참고 문서들이 말하는 파일"로 고쳐 옛 구조와 새 구조에 모두 맞게 한다. v2.0.0으로 만든 프로젝트에서는 그 자리가 첫 문서가 아니라 `shared` 문서에 있다.
- 바뀌는 앞 결정(hyeonjun, 2026-12-25): `fullstack` 기준 5는 "Next.js는 이 구조 하나"가 되고, `readable-code`의 "화면의 폴더 구조 바꾸기: 지금 구조를 그대로 씀"은 여기서 바꾼다. `fullstack`의 `areas.server`, `areas.screen` 문장은 T-065의 지침을 그대로 쓰고 경로로 기준을 고르는 설정은 만들지 않는다로 고친다(hyeonjun, 2026-12-24).
- `nextjs-adopt`의 승인된 기준 `nxa-guide`는 "features 문서는 Server Action 규칙을 되풀이하지 않고 가리킴"이라고 적고 있다. 그 문서가 `components` 문서로 바뀌므로 그 낱말만 함께 고친다. 확인 명령은 그대로다(hyeonjun이 승인함, 2026-12-25).
- 다른 작업과의 순서: 지금 열려 있는 PR과 진행 중인 작업(T-129)은 같은 파일을 고치지 않는다. T-103과 T-104는 `scripts/lib/install/`과 `docs/reference-code/`가 겹치므로 이 작업 뒤에 하고, `scripts/lib`를 옮기는 T-107은 그보다 뒤에 한다. T-108은 이 구조를 쓰므로 이 작업이 먼저다.
- 보호 파일(검사 규칙과 그 시험, 견본, 설치 화면의 글, 스킬 둘)은 사람이 승인한 목록만 바꾼다. 옛 견본 파일을 옮기고 지우는 것은 AI가 할 수 없으므로 사람이 한 번 실행할 명령을 준다.
- 한 작업, PR 하나로 한다. 설치 화면의 그림은 새 틀과 같아야 하고, React + Vite 변경은 이름뿐이라 따로 나눌 만큼 크지 않다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 검사 3을 "`app`이 `server`에서 가져올 수 있는 것은 `*-actions.ts`, `*-service.ts`, `server/auth`"로 적음 (추정): 이름이 다른 파일을 만들어 `server/db`를 돌려 쓰는 길까지 막힘. `server/auth`의 레포지토리는 막음
- `src/proxy.ts`와 `src/instrumentation.ts`에도 `app`과 같은 규칙 (추정)
- 시험 파일(`*.test.ts`)은 세 검사에서 뺌 (추정): 레포지토리 시험은 레포지토리를 불러야 함
- `src`에 정해진 폴더가 아닌 곳(예: `src/utils`)에 코드를 두면 검사가 실패 (추정): 그런 파일이 레포지토리를 다시 내보내면 화면이 그것을 가져와도 세 검사가 모두 놓침(확인함). 실패 글이 어느 폴더에 둘지 말함
- `'use server'`는 `*-actions.ts`에만 쓰고, 그 파일에는 반드시 쓰게 검사함 (추정): 화면 안에 바로 쓰면 저장 요청을 받는 자리가 흩어지고, 빠뜨리면 이름만 액션인 파일로 검사 1을 지나갈 수 있음
- `server` 파일에 `import 'server-only'`가 없으면 검사가 실패 (추정): 빠뜨리면 빌드에서 막아 주는 것이 없어짐
- 다른 폴더의 파일은 `@/server/...`처럼 `@/`로 시작하는 주소로 가져옴 (추정): `../../server/...`보다 어느 폴더인지 바로 보임. 새 패키지는 필요 없음
- 새 틀의 첫 화면은 `src/app/(app)/page.tsx` (추정): 고른 구조의 모양을 따름. 주소는 그대로 `/`
- 시험 준비 파일은 지금처럼 `src/test/setup.ts` (추정)
- 기능 이름이 `components`와 `server`에서 같은지는 검사로 막지 않고 지침과 검토로 봄 (추정): 화면만 있거나 서버만 있는 기능이 있음
- 입력 검사 라이브러리는 지금 넣지 않음 (추정): 새 틀에 입력을 받는 화면이 없음. 처음 필요할 때나 T-109에서 정함
- README의 설치 화면 그림은 다시 찍지 않음 (추정): 찍는 도구(`vhs`)가 이 컴퓨터에 없음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- Next.js의 폴더 구조: 선택지 ⓐ 지금처럼 `features`, `platform`, `shared` / ⓑ 화면은 `components/<기능>`, 서버는 `server/<기능>`, 고른 것 ⓑ, 이유: 화면과 서버가 폴더로 갈리고 파일 이름이 역할을 말함, 바꿀 때 비용: 이 구조로 만든 프로젝트는 계속 이 구조를 쓰므로 나중에 바꾸면 두 구조를 함께 돌봐야 함, 확인: 구조를 고른 것은 hyeonjun 2026-12-25("좋아 B로 확정하면 좋을것같은데"). 기획 승인은 hyeonjun 2026-12-25("추천데로")

## 사람이 답한 것
1. 화면이 페이지를 옮기지 않고 데이터를 다시 읽을 때: 추천(읽기 전용 `route.ts`를 예외로 허용) 대신 위 "들어오는 곳" 표로 정했다. `route.ts`는 내부와 외부를 가리지 않는 컨트롤러다(hyeonjun, 2026-12-25).
2. 레포지토리는 같은 기능의 서비스만 부른다(hyeonjun, 2026-12-25). 두 기능을 한꺼번에 저장하는 방법은 DB 도구를 정하는 T-109에서 함께 정한다.
