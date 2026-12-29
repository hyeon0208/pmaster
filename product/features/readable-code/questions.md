# T-103에서 정할 것

T-103은 새 Spring Boot 프로젝트가 폴더 구조를 고르게 한다: `feature-layered`(기능별 + 역할별, 지금 구조)와 `layered`(역할별). `hexagonal`은 T-104가 만든다. 승인된 기획은 `product/features/readable-code/intent.md`다. 사람이 정한 것: 구조 셋, 규모마다 추천, 구조마다 지침과 검사를 따로 둠, 값이 없는 프로젝트는 그대로, 연결한 프로젝트에는 묻지 않음.

지금 코드에서 알아 둘 것

- 새 프로젝트의 설정은 `stack`이 아니라 `apps`(앱마다 `path`, `stack`, `roles`)를 쓴다. 둘이 함께 있으면 검사가 실패한다(`docs/adr/0048`). 기획서는 그 전에 `stack.structure`에 둔다고 적었다.
- 새 프로젝트는 `scripts/lib/install/install.mjs`의 `planFiles`가 pmaster의 `backend/`와 `docs/reference-code/backend/spring-boot/`를 복사해 만든다. 업데이트는 이 두 폴더를 건드리지 않는다.
- `backend/`의 구조 검사는 Konsist 테스트(`src/test/kotlin/.../architecture/`)이고, 지금은 폴더 배치를 보지 않는다.

## 1. 고른 값을 어디에 적나

- ⓐ `apps`의 서버 앱에 `structure`를 더함(추천). 예: `{ "path": "backend", "stack": "spring-boot", "roles": ["server"], "structure": "layered" }`. 서버가 여럿이어도 앱마다 적을 수 있고 0048과 맞는다.
- ⓑ 설정 맨 위에 `structure`. 어느 앱의 것인지 알 수 없다.
- ⓒ 기획서대로 `stack.structure`. 새 프로젝트에서는 `apps`와 함께 쓸 수 없어 불가능하다.

## 2. AI가 고른 구조의 지침만 읽게 하는 법

- ⓐ 만들 때 고른 구조의 지침만 `docs/reference-code/backend/spring-boot/`에 넣음(추천). 프로젝트에 다른 구조의 글이 없으므로 섞일 수 없다.
- ⓑ 세 구조의 지침을 모두 넣고 설정의 값으로 골라 읽게 함. AI가 `**`로 모두 읽으면 섞인다.

## 3. pmaster 안에서 역할별 구조의 틀과 지침을 어떻게 두나

- ⓐ 지금 원본에서 만듦(추천): 폴더와 패키지 이름을 표 하나로 옮기고(`health/api` → `controller`, `application.dto` → `dto` 등), 글이 정말 다른 `example-domain` 지침만 `docs/reference-code/backend/spring-boot-layered/`에 따로 둠. 트랜잭션, DTO, 테스트 규칙은 두 구조가 같아 한 곳만 고치면 된다. 단점: 만든 결과를 보려면 프로젝트를 만들어 봐야 한다. 테스트가 옛 폴더 이름이 남지 않았는지 본다.
- ⓑ 역할별 지침과 코드를 통째로 따로 둠. 바로 읽을 수 있지만 같은 규칙이 두 벌이 되어 한쪽만 고치기 쉽다.

## 4. 폴더 검사가 무엇까지 막나

- ⓐ 폴더의 모양과, 컨트롤러(`@RestController`, `@Controller`)·서비스(`@Service`)·엔티티(`@Entity`)·저장소(Spring Data 인터페이스, `@Repository`)가 자기 역할의 폴더에 있는지(추천). `support/`와 시작 클래스는 뺀다. 이름이 아니라 애너테이션으로 보므로 잘못 막는 일이 적다.
- ⓑ 모양만. 컨트롤러를 `domain/`에 두어도 통과한다.
- ⓒ ⓐ에 더해 폴더 사이의 import 방향까지. 헥사고날(T-104)의 기준 9가 이것이고, 이 작업의 기준에는 없다.

## 5. 답 파일에 `structure`가 없을 때

- ⓐ 새 프로젝트를 만들 때는 `feature-layered`로 보고 설정과 답 파일에 적음(추천). 업데이트는 옛 프로젝트의 설정과 답 파일에 아무것도 적지 않는다.
- ⓑ 적지 않음. 새 프로젝트인데 무엇을 골랐는지 알 수 없다.
