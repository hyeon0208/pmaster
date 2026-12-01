# Tasks

## Document Role

이 문서는 승인된 `product/PRODUCT.md`와 `PLAN.md`를 실행 가능한 작업으로 쪼개 관리한다. 한 항목은 하나의 명확한 결과와 검증 방법을 가진다.

제품 정책을 새로 정의하지 않고 `product/PRODUCT.md`를 참조한다. 기술 선택을 새로 결정하지 않고 `PLAN.md`를 참조한다. 검증 전에는 완료 항목으로 옮기지 않는다.

## Item Format

```md
- [ ] T-001 [frontend] 닉네임 입력 검증 구현 -> depends: T-000 -> verify: 관련 Vitest 실행 -> feature: nickname -> commit: feat(fe): 닉네임 입력 검증
```

작업 번호는 이후 세션에서도 유지하며 의존 항목이 없으면 `depends`를 생략한다. 영향 범위가 있으면 `frontend`, `backend`, `design`, `infra`, `docs` 중 하나 이상을 표시한다. 각 항목에는 검증 방법과 제안 커밋 메시지를 기록한다. `verify`가 빈 항목은 `scripts/verify`가 실패시킨다. `product/features/<slug>/`가 있는 기능 작업은 `feature: <slug>`를 적는다. 진행 중인 항목은 한 번에 하나만 `In Progress`에 둔다. `In Progress`에 항목이 있으면 Claude Code Stop hook이 종료 전에 `scripts/verify`를 실행한다.

## Planned

- [ ] T-001 제품 정책과 사용자 흐름 확정 -> verify: `product/PRODUCT.md` 승인 -> commit: feat: 제품 정책 확정
- [ ] T-002 프론트엔드 프로필 제안 및 승인 -> depends: T-001 -> verify: `PLAN.md` 승인 -> commit: feat: 프론트엔드 프로필 승인
- [ ] T-003 [backend] JVM 버전과 Gradle toolchain 승인 -> depends: T-001 -> verify: `./gradlew test` -> commit: feat(be): JVM toolchain 설정
- [ ] T-004 [design] Pencil 화면과 Implementation Notes 작성 -> depends: T-001 -> verify: 관련 Pen 화면 검토 -> commit: feat: Pencil 화면 작성
- [ ] T-005 인프라 공급자와 배포 방식 승인 -> depends: T-001 -> verify: `PLAN.md` 승인 -> commit: feat: 인프라 배포 방식 승인
- [ ] T-000 [docs][backend] 템플릿 초기화·플랫폼 검토·Spring 프로필 지침 개편 -> verify: `cd backend && ./gradlew test --no-daemon` -> commit: feat: 템플릿 초기화 지침 개편

## In Progress

작업을 시작한 항목을 `Planned`에서 이곳으로 옮긴다.

## Completed

- [x] 공통 템플릿 초기화
