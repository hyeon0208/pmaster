# app-folders-connect 결정할 질문 (T-208)

기존 프로젝트를 연결할 때(`scripts/pmx-init --adopt`) 앱을 위치와 상관없이 모두 찾아 `apps` 목록과 검사 명령을 제안한다. 기획과 완료 기준은 사람이 승인했고 바꾸지 않는다: `product/features/app-folders/intent.md`("연결" 절), `product/features/app-folders-connect/approved-criteria.json`(또는 `acceptance.json`). 지금 코드는 `scripts/lib/install/adopt.mjs`(`analyze`, `adoptFiles`), `scripts/lib/install/answers.mjs`(`normalize`), 목록은 `scripts/lib/apps.mjs`, 검사는 `scripts/lib/verify/checks.mjs`. 아래는 기획이 정하지 않은 만드는 법이다.

## Q1. 답 파일에서 `apps`와 `frontend`, `backend`의 관계
스킬, 전문가 지침, CI의 Java 단계는 답의 `frontend`, `backend`로 고른다.
- a (추천): 초안은 늘 `apps`만 적고(앱이 없으면 `[]`), 코드가 `apps`에서 두 값을 계산해 쓴다. `apps`와 `frontend`/`backend`를 함께 적으면 "둘 중 하나를 지우라"며 거절한다(설정에서 `apps`와 `stack`을 다루는 법과 같음). `apps`가 없는 옛 답 파일은 전과 똑같이 `stack`을 적는다.
- b: 셋을 모두 적고 서로 맞는지 검사한다.

## Q2. 앱이 저장소 맨 위(`"."`)에 있을 때 검사가 도는 경로
`checks`의 `paths`는 폴더(`app/`)나 파일 이름만 받는다. 맨 위의 앱에는 "전체"를 적을 방법이 없다.
- a (추천): `"./"`를 "모든 파일"로 받게 `scripts/verify`를 한 줄 고친다. 나중에 새 폴더가 생겨도 검사가 빠지지 않는다. 문서만 고쳐도 앱의 검사가 돈다(목록의 기본 검사도 지금 그렇다).
- b: 연결할 때 있는 맨 위 폴더와 파일을 하나씩 적는다. 나중에 생긴 폴더를 고치면 검사가 조용히 빠진다.

## Q3. 찾은 앱 가운데 검사 명령이 하나도 없을 때
`checks`를 빼면 기본 검사(`npm run check`)가 돌아 명령이 없는 프로젝트는 늘 실패한다.
- a (추천): 앱은 있는데 명령이 없으면 `checks: []`를 적는다. 아무것도 돌지 않고, `scripts/verify`가 매번 "검사 없는 앱"으로 알린다. 연결할 때도 `To check`에서 말한다.
- b: `checks`를 빼고 기본 검사가 실패하게 둔다.

## Q4. 무엇을 앱으로 보나
- a (추천):
  - Next.js: `next` 의존성과 `app/`이나 `pages/` 폴더(지금과 같음).
  - React + Vite: `react`, `vite` 의존성과 `index.html`(Vite 앱의 시작 파일). `index.html`이 없으면 라이브러리일 수 있어 `To check`에서 묻는다. 이름이 `frontend/`인 폴더는 전처럼 의존성만으로 본다.
  - Spring Boot: `src/main`에 `@SpringBootApplication`이 있는 모듈마다 하나. 없으면 Spring Boot 플러그인을 실제로 켠 모듈, 그것도 없으면 전처럼 `backend/`. 여러 모듈의 라이브러리는 앱으로 적지 않는다.
  - 모르는 스택: `start`나 `dev` 명령이 있는 `package.json`(workspace의 맨 위는 뺌), 다른 언어의 빌드 파일(`pubspec.yaml`, `go.mod`, `pyproject.toml` 등), 이름이 `frontend/`, `backend/`인 폴더. 목록에 적지 않고 `To check`에서 앱인지 묻고 적을 줄의 모양을 보여 준다.
- b: 모르는 스택은 `frontend/`와 `backend/`만 묻는다(지금과 같음). 다른 폴더의 앱은 말없이 빠진다.

## Q5. 이미 연결한 프로젝트의 CODEOWNERS
연결한 프로젝트의 CODEOWNERS는 화면의 lint 규칙과 서버의 구조 테스트 줄을 `frontend/`, `backend/` 폴더가 있을 때만 넣는다.
- a (추천): `apps`로 연결한 프로젝트는 역할로 정해 앱이 어디에 있든 넣는다. `stack`으로 연결한 옛 프로젝트는 업데이트해도 그대로 둔다("이미 연결한 프로젝트는 그대로").
- b: 옛 프로젝트도 다음 업데이트에서 줄을 더한다.
