# actions-through-service 결정할 질문 (T-152)

새 Next.js 프로젝트의 틀(`templates/frontend/nextjs`)은 모든 요청이 서비스(`*-service.ts`, 규칙과 권한)를 거쳐 레포지토리(`*-repository.ts`, 데이터베이스)로 가게 하고 lint(`eslint.rules.js`의 `boundaries/dependencies`)로 확인한다. `route.ts`와 `page.tsx`는 `server/db`를 가져오지 못하는데, 같은 일을 하는 `*-actions.ts`는 `server` 안에 있어서 통과한다. 액션은 밖에서 누구나 부를 수 있으므로 권한 확인 없이 데이터를 바꾸는 코드가 검사를 지나간다. `order-query.ts`처럼 이름에 역할이 없는 파일을 사이에 두어도 같다. 이미 있는 프로젝트의 검사 규칙은 업데이트가 바꾸지 않으므로 새 프로젝트에만 닿는다.

지금 규칙: 레포지토리는 같은 기능의 서비스만 가져온다. `app`은 서비스, 액션, `server/auth`만 가져온다. 타입만 가져오는 것도 같은 규칙을 받는다. ADR 0040은 두 기능을 한꺼번에 저장하는 방법을 DB 도구를 정할 때 정하기로 남겨 두었다.

## Q1. `server/db`를 누가 가져올 수 있나
- a (추천): 레포지토리, `server/auth`, `server/db` 자신만. 액션은 어느 폴더에 있든(`server/auth/login-actions.ts`도) 안 됨. 이름에 역할이 없는 파일과 `server/integrations`도 안 되어 돌아가는 길이 없음. `server/auth`를 두는 까닭은 인증 라이브러리가 설정 파일에서 DB 연결을 받기 때문.
- b: a에 서비스도 더함. 서비스가 트랜잭션을 열 수 있지만, 서비스가 레포지토리 없이 바로 질의해도 통과함.
- c: 액션만 막음. 가장 작지만 액션이 `order-query.ts`를 거쳐 데이터베이스에 닿는 길이 남음.

## Q2. 서비스가 `server/db`의 타입만 가져오는 것(`import type`)
- a (추천): 막음. 다른 규칙과 같고, 필요한 타입은 레포지토리나 `schemas`가 내보냄.
- b: 타입은 통과시킴. DB 표의 모양이 서비스와 화면 쪽으로 퍼지기 쉬움.

## Q3. 액션이 `server`에서 가져올 수 있는 것을 `route.ts`와 같게 좁힐까
데이터베이스는 Q1의 a로 막힌다. 남는 것은 액션이 별도 API 서버를 부르는 `server/integrations/api-client.ts`를 서비스 없이 바로 가져오는 것이다(그 API 서버가 권한을 따로 확인함).
- a (추천): 좁힘. 액션도 `server`에서 서비스, 다른 액션, `server/auth`만 가져옴. "들어오는 곳은 모두 서비스로 간다"는 안내와 검사가 같아지고, 결제사 같은 외부 서비스를 액션이 바로 부르는 것도 막힘. 액션이 쓰던 역할 없는 도우미 파일은 `lib`나 `schemas`나 서비스로 옮겨야 함.
- b: 좁히지 않고 데이터베이스만 막음. 작업 줄에 적힌 만큼만 함.
