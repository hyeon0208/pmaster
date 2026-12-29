# T-104에서 정할 것

T-104는 새 Spring Boot 프로젝트가 셋째 폴더 구조 `hexagonal`(핵심과 연결 분리)을 고를 수 있게 한다. 승인된 모양은 `order/{domain,application/port,adapter/in,adapter/out}`이고, 약속은 "DB나 결제사를 바꿔도 핵심은 그대로"다. 승인된 성공 기준: 지침과 예시가 있다(8), 핵심 코드가 DB나 웹 코드를 가져다 쓰면 자동 검사가 실패한다(9), 설정 화면에서 골라 만든 프로젝트가 `scripts/verify --all`을 통과한다(10). 큰 서비스에 추천한다.

지금 코드에서 알아 둘 것

- 구조마다 다른 것은 `scripts/lib/install/structure.mjs`의 표(파일 자리, package, 지침의 문장)가 바꾸고, 구조를 설명하는 지침은 통째로 따로 쓴다(`docs/adr/0058`).
- 폴더 검사는 Konsist 테스트다(`FolderRules.kt`, 구조마다 `FeatureLayered.kt`, `Layered.kt`). 만든 프로젝트에서는 보호 파일이라 AI가 고치려면 사람의 승인이 필요하다.
- 서버 틀의 `support/error/ErrorCode.kt`는 `HttpStatus`를 갖는 enum이고, `BusinessException`이 그것을 받는다. 지금 값은 비어 있다.
- 공통 지침: 서비스는 `XxxReadService`, `XxxWriteService`이고 서비스 인터페이스를 만들지 않는다. 필요 없는 `Command`, `Result` 변환도 만들지 않는다.

## 1. 핵심이 가져다 쓸 수 있는 것을 어떻게 정하나

- ⓐ 허용 목록(추천): `domain`은 Kotlin과 Java 표준(`java.sql`, `java.net.http` 빼고)과 다른 `domain`만. `application`은 거기에 `application`, `@Service`, `@Transactional`, 로그(`org.slf4j`)만. 나머지는 모두 실패하고, 포트 뒤로 옮기라고 말한다. 처음 보는 DB나 웹 라이브러리도 잡는다. 단점: 계산만 하는 라이브러리를 쓰려면 사람이 목록에 넣어야 한다.
- ⓑ 금지 목록: JPA, Spring Web, Spring Data, Hibernate, JDBC 같은 이름을 적는다. 목록에 없는 라이브러리(새 결제사 SDK, HTTP 클라이언트)는 통과한다.

## 2. 핵심이 쓰는 업무 예외

핵심도 `BusinessException(ErrorCode.X)`를 던져야 하는데 `ErrorCode`가 `HttpStatus`를 갖는다.

- ⓐ `support.error`만 핵심에 열어 둠: 틀을 바꾸지 않는다. 핵심이 직접 웹 코드를 가져오지는 않지만, 거쳐서 `HttpStatus`에 닿는다.
- ⓑ 이 구조의 프로젝트에서만 `ErrorCode`가 `HttpStatus` 대신 웹과 상관없는 종류(`NOT_FOUND`, `CONFLICT` 같은 것)를 갖고, `GlobalExceptionHandler`가 상태 코드로 바꿈: 핵심이 정말 웹을 모른다. 틀 파일 두 개가 이 구조에서만 달라진다.

## 3. 요청과 응답(DTO)의 자리

- ⓐ `adapter/in/web/dto`(추천). 컨트롤러가 요청의 값을 서비스에 넘기고, 서비스가 돌려준 도메인 객체로 응답을 만든다. 화면이 바뀌어도 핵심은 그대로다.
- ⓑ `application/dto`. 다른 두 구조와 비슷하지만 핵심이 API 모양을 안다.

## 4. 도메인 객체와 JPA 엔티티

- ⓐ 나눔(추천): `domain/Profile`은 순수 Kotlin, `adapter/out/db/ProfileEntity`가 JPA 엔티티이고 `DbProfileStore`가 바꾼다. 기준 9를 지키려면 필요하다.
- ⓑ 엔티티를 `domain`에 둠: 기준 9와 맞지 않는다.

## 5. 들어오는 쪽에도 포트(서비스 인터페이스)를 두나

- ⓐ 두지 않음(추천): 컨트롤러가 서비스 클래스를 바로 부른다. 공통 규칙 "서비스 인터페이스를 만들지 않는다"와 같고 파일이 적다. 나가는 쪽(DB, 결제사)만 `application/port`에 인터페이스를 둔다.
- ⓑ 둠: 교과서 모양이지만 구현이 하나뿐인 인터페이스가 늘어난다.

## 6. 검사가 연결끼리의 방향도 보나

- ⓐ 봄(추천): `adapter/in`이 `adapter/out`을 바로 쓰면(컨트롤러가 `DbProfileStore`를 부름) 핵심을 건너뛰므로 실패시킨다.
- ⓑ 보지 않음: 승인된 기준 9에는 핵심만 적혀 있다.
