# Plan

{{name}}의 기술·플랫폼 결정을 적는다. 제품 정책은 `product/PRODUCT.md`에 있다.

## Stack

- 백엔드: Kotlin + Spring Boot(`backend/`, 패키지 `{{kotlinPackage}}`), DB PostgreSQL(`{{db}}`) <!-- if:backend -->
- 백엔드: 없음 <!-- if:!backend -->
- 프론트엔드: {{frontendLabel}}(`frontend/`) <!-- if:frontend -->
- 프론트엔드: 없음 <!-- if:!frontend -->
- 백엔드가 없어 프론트엔드에 API 계약 검사가 없다. 백엔드를 추가하면 pmaster 프론트엔드 골격에서 `check:api`·`api:types`를 다시 가져온다. <!-- if:frontend-only -->
- 디자인: {{designLabel}}
- 인프라: Terraform(`infra/`). 공급자·runtime·state backend를 여기서 정한 뒤 리소스를 만든다. <!-- if:infra -->
- 인프라: 없음 <!-- if:!infra -->

## Workflow

- 브랜치 전략: `{{branchStrategy}}`(`workflow.config.json`, `docs/configuration.md` 참고).
- 문서 언어: `{{docsLanguage}}`.
