# nextjs-adopt intent

작업: T-065. 상위 기획은 "pmaster 전문 지침 개편(expert-guides)"(hyeonjun 승인 2026-12-22)이고, 여기서는 그 4번(Next.js 한 패키지 앱을 연결한다)만 한다.

상태: 승인(hyeonjun, 2026-12-24). 구현은 T-102(#127)가 병합된 뒤에 시작한다. T-106은 기다리지 않는다(순서 바꿈, hyeonjun 2026-12-24).

인터뷰 생략: 방향과 성공 기준이 상위 기획에서 이미 승인됨.

## 한 장 요약
- 무엇·누구: 화면과 서버가 한 폴더에 있는 Next.js 앱에 pmaster를 붙이는 사람. 연결할 때 앱을 찾고, 그 뒤 AI가 서버 코드까지 맞는 지침을 읽고 고친다.
- 성공 기준: 앱이 루트, `src/`, 모노레포 안 어디에 있어도 찾거나, 애매하면 묻는다. 서버 코드가 있으면 서버와 화면 스킬이 모두 들어간다. Next.js 앱에서는 서버, 보안, 화면 지침을 늘 함께 읽는다. 기존 프로젝트의 코드는 한 글자도 바뀌지 않는다.
- 결정표:

| 항목 | 결정 | 근거 |
|---|---|---|
| 기준을 고르는 방법 | 고르지 않고 늘 모두 읽음. `areas.server`, `areas.screen` 설정은 만들지 않음 | hyeonjun 2026-12-24. 상위 기획의 결정을 바꿈(아래 "왜") |
| 서버 코드가 없는 앱 | 서버 스킬과 백엔드 지침을 미리 넣지 않음 | hyeonjun 2026-12-24, T-063(맞는 지침만 넣기) |
| 루트 앱의 테스트 명령 제안, Next.js 버전 비교 | 따로 작업 | hyeonjun 2026-12-24 |
| 앱 폴더 | 옮기지 않음 | 상위 기획 |
| 서버 코드가 있다는 기록 | 답 파일의 `backend: "nextjs"` | AI 제안. 지금도 받는 값 |

- AI가 혼자 정한 것: 아래 절.
- ⚠ 되돌리기 어려운 결정: 없음.
- 기획 검토(1명, 지적 9개): 8개를 고침. 1개(`areas`가 필요한가)는 사람이 만들지 않기로 정함. 그래서 `areas`에만 닿던 고침은 이 기획에서 함께 빠짐. [cross-review.md](cross-review.md)

## 왜

2026-12-24에 견본 앱 4개로 지금의 `scripts/pmx-init --adopt`를 돌린 결과:

| 견본 | 지금 나온 것 |
|---|---|
| 루트의 `app/`에 화면, Route Handler, Server Action | `frontend: none`, `backend: none`. 스킬 `be-feat`와 `fe-feat`, 지침 `backend`와 `frontend` 모두 없음 |
| `src/app/` | 같음 |
| 모노레포 `apps/web`, `apps/admin` | 같음. Next.js 앱이 있다는 말도 없음 |
| 서버 코드 없는 앱 | 같음 |
| 첫 견본의 답 파일에 사람이 `frontend: nextjs`를 적음 | `fe-feat`와 `frontend`만 들어감. 서버 쪽은 없음 |

`frontend/package.json`만 보기 때문이다. 또 adopt가 사람에게 물을 것(미리 보기의 "To check")은 답 파일을 주면 나오지 않는다. `pmx-adopt` 스킬은 늘 답 파일을 쓰므로 질문이 사람에게 닿지 않는다.

상위 기획은 파일 경로로 두 기준 가운데 하나를 고르게 했다. 그때는 큰 기준 문서를 생각했지만, 지침은 T-063에서 역할과 관점만 남아 하나에 약 550바이트다. 참고 문서는 어느 쪽이든 Next.js 것 하나다. 골라 읽어 아끼는 것이 작업마다 약 1KB라서, 설정을 만들지 않고 늘 모두 읽기로 했다.

## 무엇

### 1. 앱 찾기 (`scripts/lib/install/adopt.mjs`)

- git이 추적하는 `package.json` 가운데 `next`에 의존하고, 그 폴더에 `app/`, `pages/`, `src/app/`, `src/pages/` 중 하나가 있는 곳을 앱으로 본다.
- 하나면 답 초안에 `frontend: "nextjs"`를 넣는다. 루트와 `src/` 둘 다에 있으면 루트 것을 보고 그렇게 알린다(Next.js가 `src/` 쪽을 무시함).
- 둘 이상이면 고르지 않는다. 찾은 앱의 폴더를 모두 보여 주고 묻는다.
- `next`는 있는데 위의 폴더가 없으면 고르지 않고 묻는다. `frontend/`에 다른 화면 앱(React + Vite 등)이 따로 있으면 지금 답(`react-vite`)을 그대로 두고 찾은 Next.js 앱을 알리기만 한다.

### 2. 서버 코드 찾기

- Next.js가 서버에서만 돈다고 정한 것만 본다: 이름이 `route.*`, `proxy.*`, `middleware.*`인 파일(뒤의 둘은 `app/`이나 `pages/`와 같은 폴더), `pages/api/` 아래, `'use server'`, `import 'server-only'`, `getServerSideProps`, `getStaticProps`, `next/headers`, `'use cache'`.
- 하나라도 있으면 답 초안에 `backend: "nextjs"`를 넣는다. Spring 서버를 찾았으면 `backend`는 `spring-boot` 그대로다.
- 하나도 없으면 `backend: "none"`이고, "페이지가 데이터베이스나 비밀값을 직접 읽는지" 묻는다. 그렇다고 하면 `backend: "nextjs"`로 적는다.
- `frontend/`에 있고 서버 코드가 없는 Next.js 앱은 결과가 지금과 같다.

### 3. 묻기

- `--print-answers`는 물을 것을 stderr로 보인다. stdout은 지금처럼 답 JSON만이다.
- `pmx-adopt` 스킬 1단계에 이 질문들을 사람에게 묻고 답을 `frontend`와 `backend`에 적는 일을 더한다. 답을 받기 전에는 연결하지 않는다.

### 4. 설치 (`adopt.mjs`, `install.mjs`)

- `backend: "nextjs"`면 `be-feat`와 `docs/experts/backend.md`가 들어간다. 이것은 지금도 된다.
- 지금은 그때 Java 설치가 CI(`pmaster.yml`)에 딸려 오고, Kotlin 아키텍처 테스트가 없다는 알림이 나온다. `nextjs`일 때는 둘 다 빼고 API 계약 검사 알림도 뺀다.
- 루트에 `package.json`이 없는 모노레포면, 연결하는 프로젝트의 `pmaster.yml`과 다음 단계 안내에 있는 `cd frontend && npm ci`를 찾은 앱 폴더로 바꾼다. 지금은 없는 폴더로 들어가 CI가 실패한다.

### 5. 단계 스킬

- `fe-feat`: `stack.frontend`가 `nextjs`면 시작 전에 프론트엔드, 보안, 백엔드 지침을 늘 읽는다. 설치되지 않은 지침은 건너뛴다.
- `be-feat`: `stack.backend`가 `nextjs`면 맡는 곳이 `backend/`가 아니라 Next.js 앱의 서버 코드다. 같은 세 지침을 읽고, 참고 문서와 검사 명령은 `docs/reference-code/frontend/nextjs/`에서 찾는다.
- 다른 스택에서 두 스킬이 하는 일은 그대로다.
- `pmx-adopt`의 T-002(참고 문서 쓰기): 서버 코드가 있는 Next.js 앱이면 `Server` 절도 쓰게 한다. 연결한 프로젝트에는 pmaster의 참고 문서가 복사되지 않으므로, 아래 6의 규칙과 출처를 이 절에 옮기고 그 옆에 규칙을 보여 주는 기존 파일을 가리킨다. 기존 코드에 입력 검사나 권한 확인이 없으면 본보기로 삼지 않고 사람에게 알린다. 앱이 어느 폴더에 있는지는 `Commands` 절에 적는다.

### 6. Next.js 참고 문서의 서버 쪽

`docs/reference-code/frontend/nextjs/server/`를 더한다(영어만, 다른 절처럼 `[CONTEXT]`와 `[IGNORE]` 두 파일). 2026-12-24에 공식 문서로 확인한 내용:

| 주제 | 규칙 | 출처(nextjs.org/docs/app) |
|---|---|---|
| Route Handler | 권한은 handler 안에서 확인. proxy에만 맡기지 않음. 본문의 형식과 크기를 검사. 오류 글에 안쪽 정보를 넣지 않음 | guides/backend-for-frontend |
| 화면에서 자기 handler 부르기 | Server Component는 데이터를 바로 읽고 자기 Route Handler를 거치지 않음 | guides/backend-for-frontend |
| Server Action | action마다 로그인, 권한(그 자료의 주인인지), 입력을 확인. 화면이 쓰는 값만 돌려줌 | guides/data-security, guides/server-actions |
| 서버 전용 코드 | 데이터베이스와 비밀값은 `server-only` 모듈에만. `NEXT_PUBLIC_`이 붙은 값은 브라우저로 나감 | guides/data-security |
| 사용자별 캐시 | `use cache`와 `use cache: remote`는 모든 사용자가 함께 씀. 사용자별 값은 캐시하지 않거나 `use cache: private`(`cacheComponents`가 켜져 있어야 함) | api-reference/directives/use-cache-private, use-cache-remote |

`features/`에 있는 Server Action 문단은 여기로 옮기고 한 줄로 가리킨다. 첫 문서의 "첫 버전은 화면만 있고 Spring API를 부른다"는 "새 프로젝트의 틀은 화면만"으로 고친다. 데이터베이스 라이브러리는 적지 않는다(T-109).

### 7. 이미 연결한 프로젝트

`pmx-init.answers.json`의 `frontend`와 `backend`를 `nextjs`로 고치고 다음 릴리스의 업데이트를 받으면 스킬, 지침, 설정의 `stack`이 더해진다. 지금 코드의 계획 함수로 확인했고 `update.mjs`는 고치지 않는다. 이미 최신이면 업데이트가 바로 끝나므로 그 전에는 켤 수 없다. 방법을 CHANGELOG와 `docs/configuration.md`에 적는다. 답을 고치지 않은 프로젝트는 그대로다.

## 바꿀 보호 파일

승인받은 5개: `scripts/lib/install/adopt.mjs`, `scripts/lib/install/install.mjs`, `.claude/skills/be-feat/SKILL.md`, `.claude/skills/fe-feat/SKILL.md`, `.claude/skills/pmx-adopt/SKILL.md`. 다른 보호 파일이 필요해지면 고치지 않고 멈춰서 적는다.

## 범위 밖

- 파일 경로로 기준을 고르는 설정과 스크립트. T-108에 정말 필요하면 그때 만든다.
- 루트 앱의 테스트 명령을 `checks`로 제안하기, 루트 앱의 `next` 버전을 기준과 비교하기. 지금도 미리 보기가 `checks`를 직접 적으라고 알린다.
- 새 풀스택 프로젝트 만들기(T-108), 데이터베이스 라이브러리(T-109).
- 화면 코드가 서버 코드를 가져다 쓰면 실패하는 검사(T-108의 성공 기준 4).
- 모노레포의 다른 서버(NestJS 등), Next.js가 아닌 풀스택 앱.

## 용어

없음

## 결정

- 위 결정표.
- 데이터, 플랫폼, 비용, 개인정보, 운영: 해당 없음. 실행되는 서비스가 아니라 연결 도구와 문서다. 새 라이브러리는 없다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 서버 코드가 있다는 것을 답 파일의 `backend: "nextjs"`로 남김 (추정): 지금도 받는 값이라 새 설정과 업데이트 변경이 필요 없다.
- 서버 코드는 Next.js가 정한 것으로만 찾음 (추정): `server/`, `db/` 같은 폴더 이름은 짐작이므로 묻는다.
- 루트에 `package.json`이 없고 앱이 여러 개면 CI의 설치 줄을 앱마다 한 줄씩 둠 (추정): 어느 앱을 고르든 그 앱의 검사가 돌 수 있다.
- 새 Next.js 프로젝트에서도 `fe-feat`가 세 지침을 읽음 (추정): "Next.js 앱에서는 늘 모두"를 한 가지 규칙으로 둔다. 설치된 것만 읽는다.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음. `areas` 설정을 만들지 않기로 해서 없어졌다.
