# Tasks

승인된 `product/PRODUCT.md`와 `PLAN.md`를 작업으로 나눈다. 스킬은 `SKILLS.md`에서 고른다. 절 제목과 `-> verify:` 같은 필드 이름은 `scripts/verify`가 읽으므로 영어로 둔다. In Progress에는 한 번에 하나만 두고, 있으면 Stop hook이 세션 종료 전에 `scripts/verify`를 돌린다. `files:`에는 작업이 바꿀 폴더와 파일을 쉼표로 나눠 적는다. `scripts/pmx-session plan`이 `depends:`와 함께 보고 병렬로 해도 되는 작업을 찾는다.

`TASKS.md`에는 남은 작업과 진행 중인 작업만 둔다. 끝난 작업은 `node scripts/lib/task-done.mjs <작업 번호>`가 `TASKS-DONE.md`로 옮긴다. 새 작업에는 두 파일에 없는 번호를 쓴다.

```md
- [ ] T-010 [backend] 주문 API 추가 -> depends: T-002 -> files: backend/orders/ -> verify: `scripts/verify` -> feature: orders -> skill: pmx-run -> commit: feat(be): 주문 API
```

## Planned

- [ ] T-001 [docs] 제품 정책과 사용자 흐름 확정 -> verify: 사람이 `product/PRODUCT.md` 승인, 이어서 `pmx-fit`으로 전문가 가이드를 서비스에 맞춤 -> commit: feat: 제품 정책
- [ ] T-002 [docs] 첫 기능 기획(`pmx-plan`) -> depends: T-001 -> verify: 사람이 그 기능의 `acceptance.json` 승인 -> skill: pmx-plan -> commit: test: 첫 기능 수용 기준
- [ ] T-003 [infra] 인프라 공급자와 배포 방식 결정 -> depends: T-001 -> verify: 사람이 `PLAN.md` 승인 -> commit: feat: 인프라 계획 <!-- if:infra -->

## In Progress
