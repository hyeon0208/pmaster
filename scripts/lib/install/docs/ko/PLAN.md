# Plan

{{name}}의 기술·플랫폼 결정을 적는다. 제품 정책은 `product/PRODUCT.md`에 있다.

## Stack

고른 것 하나에 한 줄. 이유는 결정 기록(`docs/adr/NNNN-….md`)에 쓰고 링크한다. 버전은 `docs/reference-code/`의 기준 버전을 따른다. 데이터 책임·인증·동시성은 여기 쓰지 않고 서비스 위키(`docs/wiki/`, 목록은 `docs/wiki/index.md`)에 쓴다.

| 분야 | 고른 것 | 버전 | 결정 기록 |
|---|---|---|---|
| 백엔드 | Kotlin + Spring Boot (`backend/`, `{{kotlinPackage}}`) | — | — | <!-- if:backend -->
| DB | PostgreSQL (`{{db}}`) | — | — | <!-- if:backend -->
| 백엔드 | 없음 | — | — | <!-- if:!backend -->
| 프론트엔드 | {{frontendLabel}} (`web/`) | — | — | <!-- if:frontend -->
| 프론트엔드 | 없음 | — | — | <!-- if:!frontend -->
| 디자인 | {{designLabel}} | — | — |
| 인프라 | Terraform(`infra/`). 공급자·runtime·state backend를 여기서 정한 뒤 리소스를 만든다 | — | — | <!-- if:infra -->
| 인프라 | 없음 | — | — | <!-- if:!infra -->
| 호스팅 | 정할 것 | — | — |
| Git 모드 | `{{gitMode}}` (`docs/pmaster/configuration.md` 참고) | — | — |
| 문서 언어 | `{{docsLanguage}}` | — | — |

백엔드가 없어 프론트엔드에 API 계약 검사가 없다. 백엔드를 추가하면 pmaster 프론트엔드 골격에서 `check:api`·`api:types`를 다시 가져온다. <!-- if:frontend-only -->
