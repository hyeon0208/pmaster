# Project Instructions

## Sources of Truth

작업 우선순위는 이 문서, 가장 가까운 패키지 `AGENTS.md`, `PRODUCT.md`, `PLAN.md`, `TASKS.md`, 해당 구현 레퍼런스, 기존 코드 순서다. 규칙이 충돌하면 구현하지 말고 차이를 명시한다.

`PRODUCT.md`는 제품 정책의 기준이다. `PLAN.md`는 서비스별 기술·플랫폼·배포 결정을 기록한다. 제품 정책을 코드, 지침, 작업 목록에 중복하지 않는다.

## Change Rules

* 요청 범위만 변경하고, 기존 staged 또는 untracked 변경을 되돌리지 않는다.
* 새 라이브러리, 클라우드 서비스, 인증 체계는 필요성과 현재 버전을 확인한 뒤 사용자 승인을 받아 도입한다.
* 프레임워크·SDK·클라우드 API처럼 버전 의존적인 구현은 Context7 또는 공식 문서로 확인한다.
* JVM 버전은 `PLAN.md`에서 승인한다. Gradle toolchain, Docker 이미지, GitHub Actions Java 버전은 항상 같은 JVM 버전으로 맞춘다.
* 작업 시작과 완료 시 `TASKS.md`를 갱신한다.
* 사용자 문서와 운영 로그는 한국어로 작성한다. 코드 식별자와 API 필드는 영어로 작성한다.

## Design Synchronization

UI 구현 전 `design/<service-slug>.pen`의 관련 화면과 `Implementation Notes`를 확인한다. 화면 정책이나 사용자 흐름이 바뀌면 Pen 영향과 `PRODUCT.md` 영향을 함께 확인한다. 화면에 영향을 주지 않는 내부 변경은 Pen을 수정하지 않는다.

화면 프레임에는 사용자에게 보이는 시각 요소만 둔다. UX 정책, 상태, 애니메이션, 구현 제약은 Pen의 `Implementation Notes` 페이지에만 둔다.

## Reference Code

구현 전 관련 `docs/reference-code/**/[CONTEXT]_guidelines.md`를 읽고 같은 패턴을 사용한다. `[IGNORE]_deprecated.md`의 코드는 새 코드에 사용하지 않는다. 실제 프로젝트의 안정된 패턴이 레퍼런스와 다르면 실제 코드를 우선하고, 의도적으로 표준을 바꾸는 변경에서 레퍼런스도 함께 갱신한다.

## Verification and Report

변경 범위에 맞는 최소 검증을 실행하고 실행하지 않은 검증을 통과했다고 작성하지 않는다. 완료 보고에는 수정 내용, 파일, 검증, 참고 문서·MCP, 남은 위험을 짧게 적는다.
