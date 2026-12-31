---
description: 앱이 어디에 있는지 아는 법: 설정의 앱 목록, 목록이 없는 프로젝트, 기본 검사, 연결할 때 앱을 찾는 법, 디자인 폴더
paths:
  - scripts/lib/apps.mjs
  - scripts/lib/verify/checks.mjs
  - scripts/lib/install/find-apps.mjs
---
# 앱 목록

앱은 따로 배포하는 것 하나다. `workflow.config.json`의 `apps`에 앱마다 위치(`path`), 스택(`stack`), 역할(`roles`: 화면 `screen`, 서버 `server`)을 적는다. 적는 법은 [설정 문서](../../pmaster/configuration.ko.md)의 `apps`에 있다.

목록을 읽는 코드는 `scripts/lib/apps.mjs` 하나다. 다른 코드와 스킬은 폴더 이름을 짐작하지 않고 여기에 묻는다. 사람과 스킬은 `node scripts/lib/apps.mjs`로 본다. 새 프로젝트의 Spring Boot 앱에는 고른 폴더 구조(`structure`)도 있고, 그때만 목록과 새 세션 안내에 보인다.

## 흐름

```mermaid
flowchart LR
  C["설정의 apps"] --> A["apps.mjs"]
  O["목록이 없으면: stack, frontend/, backend/"] --> A
  A --> V["verify: 앱마다 기본 검사"]
  A --> R["검토: 화면인지 서버인지"]
  A --> S["스킬, 세션 안내, doctor, worktree-deps, dev-up"]
  A --> D["디자인 폴더: 승인 대기, 위키 목차"]
  A --> G["plan gate: 디자인 승인 전에 막을 화면 코드"]
```

## 규칙

- 파일의 앱은 폴더 단위로 가장 깊은 `path`로 정한다(`ownerOf`). `"."`인 앱은 나머지를 모두 갖지만 디자인 페이지(디자인 폴더의 `.html`, `.pen`, `.md`)는 뺀다. 그 옆의 코드(`design/tokens.ts`)는 앱의 것이다. 검토와 화면 코드를 막는 hook은 `"."`인 앱에서 프로젝트 전체의 파일(문서, `scripts/`, `infra/`, 맨 위의 json·yaml·toml과 `.`으로 시작하는 파일, `Dockerfile`, `Makefile`)을 화면이나 서버로 보지 않는다(`rolesOf`). 그 hook에는 디자인 폴더 전체가 화면 코드가 아니다(`isScreenCode`).
- `docs/`, `scripts/`, `product/`의 파일은 앱이 거기 있어도 맨 위의 문서·설정·스크립트 검사도 부른다.
- 스택은 `STACKS` 표 하나에 등록한다: 참고 문서의 자리, 빌드 파일, 비교할 버전, 기본 검사, 서버까지 맡을 수 있는지, 고를 수 있는 폴더 구조. 표에 없는 스택도 적을 수 있지만 기본 검사가 없다.
- 기본 검사의 이름은 폴더에서 나온다: `web-check`, `backend-test`, `apps/shop`은 `apps-shop-check`, `"."`은 `app-check`. 실수 기록과 로그가 이 이름을 쓰므로 바꾸면 이어지지 않는다. 두 앱의 이름이 같아지면(`apps/shop`과 `apps-shop`) 실패하지만, `checks`가 있는 프로젝트는 자기 이름을 쓰므로 괜찮다.
- 서버 앱이 바뀌면 `check:api` 명령이 있는 화면 앱마다 그것을 돌린다. 그 앱의 `check`가 함께 돌고 그 안에 `npm run check:api`가 적혀 있을 때만 따로 돌리지 않는다.
- npm workspace의 앱은 패키지가 위 폴더에 설치되므로, `node_modules`를 `workspaces`가 적힌 위 폴더에서 찾는다(앱에 자기 `package-lock.json`이 없을 때).

## 목록이 틀렸을 때

| 경우 | `scripts/verify` |
|---|---|
| 목록의 모양이 틀림, `stack`과 함께 있음 | 실패 |
| 적은 앱의 폴더나 빌드 파일이 없음, 저장소 밖으로 가는 링크, 폴더의 실제 이름과 다른 `path`(안쪽 링크, 대소문자) | 바뀐 파일과 상관없이 늘 실패 (`<폴더>-place`) |
| 기본 검사가 없는 스택, `checks`가 보지 않는 앱 | 통과. "검사 없는 앱"으로 매번 알림 |
| 폴더가 남은 앱을 목록에서 뺌 | 통과. 그 변경에서 알림(설정은 사람의 승인으로만 바뀜) |

확인문을 지웠는지 보는 `scripts/audit-run`은 목록을 보지 않고 모든 폴더를 본다. 목록에서 앱을 빼는 것으로 피할 수 없게 한 것이다.

## 목록이 없는 프로젝트

`frontend/package.json`과 `backend/`의 Gradle 파일, 옛 `stack`을 같은 모양으로 바꾼다. 기본 검사는 스택 이름이 아니라 있는 파일로 정하고, `check:api`는 명령이 있는지 보지 않고 돌린다. 앱의 검사가 함께 돌면 `check:api`는 돌리지 않는다. 모두 전과 같게 두려는 것이다. 자리를 모르는 앱(`path`가 `null`)은 "place unknown"으로 보이고 실패하지 않는다.

## 새 프로젝트

`pmx-init`은 화면을 `web/`, 서버를 `backend/`, 디자인 규칙을 `design/`에 만들고 `apps`에 화면부터 적는다. pmaster 저장소의 원본은 `frontend/`와 `templates/frontend/nextjs/`에 그대로 있고, 만들 때 `install.mjs`의 `mapPath`(자리)와 `inFolders`(글 속의 이름)가 바꾼다. 원본에 폴더 이름을 새로 적으면 `inFolders`도 고친다. 빠뜨리면 `scripts/test/app-new-project.test.mjs`의 `app-new`가 실패한다. 화면이 없거나 답이 `design: none`이면 `design/`을 만들지 않는다.

Spring Boot 서버는 폴더 구조를 고른다. 고른 것이 서버 앱의 `structure`에 남고, 그 구조의 코드, 지침, 폴더 검사만 들어간다.

| 값 | 모양 | 만드는 법 |
|---|---|---|
| `feature-layered` | `order/{api,application,domain,infrastructure}` | pmaster의 원본 그대로 |
| `layered` | `controller/`, `service/`, `repository/`, `domain/`, `dto/` | `install/structure.mjs`가 원본의 자리, package, 지침의 문장을 표로 바꾸고, 구조를 설명하는 지침은 `docs/reference-code/backend/spring-boot-layered/`의 것을 넣음 |
| `hexagonal` | `order/{domain,application/port,adapter/in,adapter/out}` | 같은 방법. 따로 쓴 지침은 `spring-boot-hexagonal/`에 있고, `ErrorCode`와 `GlobalExceptionHandler`의 몇 줄도 표로 바꿈 |

- 원본 지침에서 폴더를 말하는 문장을 고치면 그 표도 고친다. 표의 문장이 원본에 정확히 한 번 없으면 만들기가 실패한다.
- 폴더 검사는 서버 테스트의 `StructureTest`다(`FolderRules.kt`). 컨트롤러, 서비스, 엔티티, 저장소를 애너테이션과 부모로 알아보고, 옮길 폴더를 말한다. `hexagonal`에서는 핵심(`domain`, `application`)이 허용 목록에 없는 것을 가져다 쓰는지와 연결끼리의 방향도 본다(`Hexagonal.kt`, 이름을 찾는 것은 `HexagonalNames.kt`). Kotlin 파일만 본다.
- 만들 때 쓰는 파일은 git이 아는 것뿐이다. 지침이나 검사 파일을 새로 만들면 `git add`를 해야 테스트가 만드는 프로젝트에 들어간다.
- 값은 만들 때의 기록이다. 바꿔도 코드와 검사는 그대로다. 업데이트는 값을 더하지 않고, 연결한 프로젝트에는 묻지 않는다.

## 기존 프로젝트를 연결할 때

`pmx-init --adopt`는 git에 올라간 파일에서 앱을 모두 찾아 답 파일의 `apps`와 `checks`로 제안한다(`install/find-apps.mjs`). 사람이 목록을 승인하면 설정에 `apps`를 적고 `stack`은 적지 않는다.

| 앱으로 보는 것 | 기준 |
|---|---|
| Next.js | `next` 의존성과 `app/`이나 `pages/`(`src/` 안도. 둘 다 있으면 Next.js처럼 맨 위 것만 보고 알림). 서버 코드가 있으면 `server` 역할도. 없으면 물음 |
| React + Vite | `react`, `vite` 의존성과 `index.html`(Vite 앱의 시작 파일). 없으면 라이브러리일 수 있어 앱으로 적지 않고 묻는다. `frontend/`는 의존성만으로 |
| Spring Boot | `src/main`에 `@SpringBootApplication`이 있는 모듈마다 하나. 없으면 플러그인을 켠 모듈, 그것도 없고 맨 위에 플러그인이 적혀 있으면 `backend/`. 라이브러리만 쓰는 모듈은 묻는다 |

- 서버 코드는 Next.js가 서버에서만 돈다고 정한 것으로만 찾는다(`hasServerCode`): `route.*`, `proxy.*`, `middleware.*`, `pages/api/`, `'use server'`, `'use cache'`, `server-only`, `next/headers`, `getServerSideProps`, `getStaticProps`. `server/`, `db/` 같은 폴더 이름은 짐작이라 세지 않고, 페이지가 데이터베이스나 비밀 값을 직접 읽는지 묻는다. 맨 위 `app/`이나 `pages/` 때문에 Next.js가 무시하는 `src/app`, `src/pages`에서는 경로로 정해지는 것(`route.*`, `pages/api/`, `getServerSideProps`, `getStaticProps`)은 세지 않고 `'use server'`, `'use cache'`, `server-only`, `next/headers`는 센다: 앱이 그 코드를 가져다 쓸 수 있다.
- `next` 의존성은 있는데 `app/`이나 `pages/`가 없는 패키지는 Next.js 앱인지 묻는다.
- 그 밖에 짐작하지 않고 `To check`에서 묻는 것(`unknownFolders`): `start`나 `dev` 명령이 있는 다른 패키지, 다른 언어의 빌드 파일, 정체를 모르는 `frontend/`와 `backend/`, 목록에 쓸 수 없는 글자가 든 폴더의 앱. 찾은 앱이나 다른 모르는 폴더의 안에 있어도 묻는다(Flutter, React Native 같은 모바일 앱의 `android/`는 뺌). 사람이 고친 답 파일로 돌려도, 그 목록이 정하지 않은 것은 다시 묻는다.
- 검사는 앱의 npm `check`, 없으면 `test`, Gradle 빌드마다 `./gradlew test` 하나다. 맨 위의 앱은 `paths`가 `"./"`(모든 파일)라 나중에 생긴 폴더도 본다. 이것은 다른 앱을 본 것으로 세지 않는다. 어느 앱에도 명령이 없으면 `checks: []`를 적어 기본 검사가 늘 실패하지 않게 하고, `scripts/verify`가 "검사 없는 앱"으로 매번 알린다.
- 답 파일은 `apps`와 `frontend`, `backend`를 함께 받지 않는다. 스킬과 전문가 지침은 `apps`에서 계산한 두 값으로 고른다(`answers.mjs`의 `areaStacks`). 스택마다 다르지 않고 화면이나 서버가 하나라도 있는지만 보므로, 스택이 여럿이어도 빠지는 것이 없다. `apps`가 없는 옛 답 파일은 전처럼 `stack`을 적는다.
- `pmaster.yml`은 역할과 상관없이 `package.json`이 있는 앱과 npm 검사가 도는 폴더마다 `npm ci`를 한다. 위 폴더의 `workspaces`에 들고 자기 lock이 없는 앱은 그 위 폴더에서 한다. Java는 Spring Boot 앱이나 Java가 필요한 검사가 있을 때만 설치한다. CODEOWNERS의 lint·구조 규칙 줄은 앱의 역할로 넣는다. `stack`으로 연결한 옛 프로젝트는 둘 다 전과 같다(`frontend/`, `backend/` 폴더로 정함).
- 업데이트는 설치 줄과 CODEOWNERS를 답 파일의 `apps`로 다시 계획한다. 연결한 뒤 설정에 앱을 더하면 `pmaster.yml`의 설치 줄은 사람이 더한다.

## 디자인 폴더

프로젝트마다 하나다. `frontend/design/`이 있으면 그것, 없으면 `design/`이다. 둘 다 없으면 `apps`가 있는 프로젝트만 `design/`으로 본다. 위키 목차는 git이 아는 파일로 정한다(clone마다 같아야 하므로). 이 폴더에 서비스 전체의 [디자인 캔버스](design-canvas.md)가 있다.

## 한계

- 연결할 때 pnpm, yarn, Maven의 검사 명령은 만들지 않는다. `pmaster.yml`의 설치도 `npm ci`뿐이라 `package-lock.json`이 없는 앱은 `To check`에서 알린다.
- `scripts/dev-up`은 화면 앱의 compose 서비스 이름이 폴더 이름과 같다고 본다. 서버 앱이 여럿이면 `gradlew`가 있는 첫 앱을 띄운다.

왜: [새 프로젝트와 연결에 관한 결정](../decisions/projects.md), `docs/adr/0045`(역할 이름의 폴더와 목록), `0048`(`stack`과 함께 쓰지 않음), `0049`(디자인 폴더), `0058`(폴더 구조), `0060`(핵심과 연결 분리).

원본: 기획서와 검토 기록(커밋 914070dc) `product/features/app-folders/`, `product/features/app-folders-list/`, `product/features/app-folders-new/`, `product/features/app-folders-connect/`, `product/features/connect-missed-apps/`, `product/features/nextjs-adopt/`. 그 밖에 `product/features/readable-code/`
