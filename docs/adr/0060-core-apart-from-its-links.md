---
description: Read when you wonder what the core of a hexagonal project may import and why, why ErrorCode has no HTTP status there, or why it has a JPA entity apart from the domain class.
---
# 0060 핵심과 연결 분리 구조에서 핵심은 허용한 것만 가져다 쓴다

- 날짜: 2026-12-29
- Status: 구조와 이름은 사용자 결정(2026-12-23). 아래의 방법은 accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/readable-code/` (TASKS.md T-104)

## 맥락

새 프로젝트의 세 번째 폴더 구조 `hexagonal`은 핵심(`domain`, `application`)이 DB와 웹을 몰라야 뜻이 있다. 폴더만 나누면 AI가 서비스에서 JPA 저장소를 바로 부르기 쉽다. 폴더 구조를 고르고 만드는 방법은 0058에서 정했다.

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 핵심이 쓸 수 있는 것 | 허용 목록 | 금지 목록: 처음 보는 결제사 SDK나 HTTP 클라이언트를 놓침 |
| 업무 예외 | 이 구조에서만 `ErrorCode`가 웹과 상관없는 종류(`Kind`)를 갖고 `GlobalExceptionHandler`가 상태 코드로 바꿈 | `HttpStatus`를 그대로 둠: 핵심이 거쳐서 웹을 알게 됨. 세 구조 모두 바꿈: 다른 구조에는 이유가 없음 |
| 도메인과 엔티티 | 나눔. 엔티티는 `adapter/out/db`에 | 한 클래스: 핵심에 JPA가 들어옴 |
| 요청과 응답 | `adapter/in/web/dto`. 컨트롤러가 도메인 객체로 응답을 만듦 | `application/dto`: 화면이 바뀌면 핵심이 바뀜 |
| 포트 | 나가는 쪽에만 | 들어오는 쪽에도: 구현이 하나뿐인 서비스 인터페이스가 늘어남 |
| 연결끼리의 방향 | 검사함 | 핵심만 검사: 컨트롤러가 저장소를 바로 불러 서비스의 규칙과 권한 확인을 건너뜀 |

## 결정

- 목록은 `Hexagonal.kt`에 있다. `domain`은 Kotlin 표준, `java.time`, `java.util`, `java.math`, 다른 도메인. `application`은 거기에 `application`, `@Service`, 트랜잭션, 로그. 둘 다 `support`에서는 `BusinessException`과 `ErrorCode`만 쓰고, 그 두 파일이 쓰는 라이브러리도 도메인의 목록으로 본다. 두 파일도 `support`이므로 기능의 코드는 도메인이라도 쓰지 못한다: 쓰면 모든 기능이 그 기능에 기대게 된다. 계산만 하는 라이브러리는 사람이 승인하면 넣는다.
- `adapter/in`은 포트, `adapter/out`, JPA, JDBC를 쓰지 못한다. `adapter/out`은 `adapter/in`을 쓰지 못한다. 다른 기능의 도메인과 서비스는 쓸 수 있지만 포트와 `adapter/out`(저장소, 엔티티)은 쓸 수 없다. 포트만 막으면 그 뒤의 저장소를 바로 쓰는 길이 남는다. 다른 기능의 행은 엔티티가 아니라 id로 가리킨다. `support`는 기능의 코드를 쓰지 못하고, 컨트롤러는 DB 코드를 쓰는 `support`의 클래스를 쓰지 못한다. 다른 `support` 클래스를 거쳐서 쓰는 것도 같다.
- 포트는 `application` 아래 어디든 `port` 폴더에 있는 것이다.
- import 없이 쓴 이름은 `HexagonalNames.kt`가 찾는다. 주석과 글을 빼고 글 속의 `${}` 코드는 남긴 뒤, 테스트가 쓰는 라이브러리에 실제로 있는 package와 견준다. 거기에 없어도 클래스 앞의 소문자 이름은 package로 보고, 프로젝트에서 값으로 쓰는 이름만 뺀다(`cart.Line(1)`). import에 적힌 이름은 언제나 가져온 것으로 본다. 맨 앞 이름의 목록(`org`, `com`)으로 찾으면 목록에 없는 라이브러리를 놓친다. Kotlin 컴파일러의 글 읽는 부분(`KotlinLexer`)은 Konsist가 실행할 때 이미 함께 오지만, 테스트 코드가 쓰려면 의존성 한 줄을 더해야 하고 그것은 사람이 승인한다. 안정된 공개 API가 아니라 Konsist의 버전에 맞춰야 하기도 하다. 승인하면 `HexagonalNames.kt`의 `KotlinCode`를 이것으로 바꿀 수 있다. 컴파일된 클래스를 JDK의 `java.lang.classfile`로 읽는 방법은 이름을 추측하지 않아도 되지만, 일부러 틀리게 쓴 예시까지 컴파일하려면 이 프로젝트에 없는 라이브러리가 필요하고, 상수와 타입 별칭은 남지 않아 글을 보는 검사도 함께 있어야 한다. 핵심만 따로 컴파일하는 Gradle source set은 프로젝트의 라이브러리와 다른 폴더의 코드를 컴파일러가 막아 준다. 하지만 JDK의 `java.sql`과 `java.net.http`, 도메인이 `application`을 쓰는 것, 다른 기능의 포트, 연결끼리의 방향은 못 막아 이 검사가 여전히 필요하고, 만든 프로젝트마다 빌드가 달라진다. 나중에 더할 수 있는 방법으로 남긴다.
- 같은 폴더의 것과 별표로 가져온 것은 짧은 이름으로 쓴다. 그래서 프로젝트의 파일이 선언한 이름을 모아, 그 파일에서 보이는 이름을 쓰는지도 본다.
- `adapter/in`과 `adapter/out` 아래의 폴더 이름은 자유다. 연결하는 것마다 이름이 다르다.
- 만드는 법은 0058의 표를 그대로 쓴다. 도메인, DB 연결, 포트, 예시 폴더의 지침만 `docs/reference-code/backend/spring-boot-hexagonal/`에 따로 쓴다. 0058은 이 구조를 따로 판단하라고 했고, 공통 규칙(트랜잭션, 비밀값, 테스트)이 같은 글로 남는 쪽이 나았다.

## 결과

- 저장할 때 있던 엔티티를 읽어 값을 옮기는 코드를 기능마다 쓴다. 엔티티를 새로 만들어 저장하면 만든 시각이 사라진다.
- 검사는 Kotlin 파일에 적힌 이름만 본다. 같은 프로젝트의 Java 파일, 리플렉션, 부른 함수가 돌려준 값의 타입, 기호로 부르는 함수(`operator fun`)는 보지 않는다. `java.lang`의 클래스는 어디서나 import 없이 쓸 수 있으므로 막지 않는다.
- 컨트롤러 쪽은 허용 목록이 아니다: 웹, 예약 작업, 메시지처럼 들어오는 연결마다 쓰는 라이브러리가 달라 고칠 때마다 사람의 승인이 필요해진다. 대신 package에 `jdbc`, `jpa`, `sql` 같은 말이 있으면 처음 보는 것도 막고, 그런 말이 없는 DB 라이브러리만 이름을 적는다(`databasePackages`). 이름을 적지 않은 것은 놓칠 수 있다. `port` 폴더 밖에 둔 인터페이스는 포트로 보지 않는다.
- 서비스를 거치게 할 뿐, 서비스가 권한을 확인하는지는 모른다.
- 있던 프로젝트와 다른 두 구조의 프로젝트는 그대로다. 요청·응답 지침의 예시에서 틀린 이름 하나(`ProfileSaveResponse`)만 새 프로젝트에서 고쳐진다.
