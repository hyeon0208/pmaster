# Tasks

## Document Role

이 문서는 승인된 `PRODUCT.md`와 `PLAN.md`를 실행 가능한 작업으로 쪼개 관리한다. 한 항목은 하나의 명확한 결과와 검증 방법을 가진다.

제품 정책을 새로 정의하지 않고 `PRODUCT.md`를 참조한다. 기술 선택을 새로 결정하지 않고 `PLAN.md`를 참조한다. 검증 전에는 완료 항목으로 옮기지 않는다.

## Item Format

```md
- [ ] [frontend] 닉네임 입력 검증 구현 -> verify: 관련 Vitest 실행
```

영향 범위가 있으면 `frontend`, `backend`, `design`, `infra`, `docs` 중 하나 이상을 표시한다. 진행 중인 항목은 한 번에 하나만 `In Progress`에 둔다.

## Planned

- [ ] 제품 정책과 사용자 흐름 확정
- [ ] 프론트엔드 프로필 제안 및 승인
- [ ] [backend] JVM 버전과 Gradle toolchain 승인 -> verify: `./gradlew test`
- [ ] Pencil 화면과 Implementation Notes 작성
- [ ] 인프라 공급자와 배포 방식 승인

## In Progress

작업을 시작한 항목을 `Planned`에서 이곳으로 옮긴다.

## Completed

- [x] 공통 템플릿 초기화
