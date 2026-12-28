# Service Plan

## Document Role

이 문서는 `product/PRODUCT.md`의 정책을 구현하기 위해 승인된 기술 결정을 기록한다. 각 결정에는 선택 내용, 필요한 이유, 영향 범위를 짧게 남긴다.

제품 규칙과 사용자 흐름의 기준은 `product/PRODUCT.md`에 둔다. 개별 구현 작업은 `TASKS.md`에, 끝난 작업은 `TASKS-DONE.md`에 둔다. 미승인 가정이나 미래 확장 계획을 사실처럼 기록하지 않는다.

## Include

* 승인된 프론트엔드 프로필, 플랫폼 SDK, 상태·라우팅·API 경계 결정
* 백엔드 JVM 버전, Gradle·Kotlin·Spring Boot 호환성, 도메인 경계, API 계약, 데이터 책임, 인증과 동시성 결정
* Terraform 공급자, 런타임, state backend, 환경, 배포와 비밀값 책임
* 공통 패키지 지침으로 표현할 수 없는 서비스별 구현 규칙

## Exclude

* 제품 정책 전문 또는 화면 문구의 복사
* 아직 검증되지 않은 라이브러리·인프라의 선제 도입
* 구현 진행 상태와 완료 체크리스트

## Frontend Decision

플랫폼, 서비스 규모, 승인된 프론트엔드 프로필, 외부 SDK를 기록한다.

## Backend Decision

승인된 JVM 버전과 Gradle·Kotlin·Spring Boot 호환성을 먼저 기록한다. 이어서 도메인, 데이터 모델 경계, 인증 요구와 API 계약 결정을 기록한다.

## Infrastructure Decision

Terraform 공급자, 런타임, 상태 저장소, 환경, 데이터베이스 책임과 배포 값을 기록한다.

## Service-specific Conventions

공통 패키지 지침으로 표현할 수 없는 서비스별 구현 규칙만 기록한다.
