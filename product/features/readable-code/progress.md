# readable-code 진행 기록

T-102: 이름 규칙과 용어집. T-103: 폴더 구조 설정과 역할별 구조.

- 2026-12-24 task: T-102
- 2026-12-23 approval: 기획서(세 구조, 용어집, 이름 규칙)와 ⚠ 결정 by hyeonjun, "승인 추천데로"
- 2026-12-24 review: plan 1 reviewers, 10 findings (10 fixed)
- 2026-12-24 reviewers: default (by hyeonjun)
- 2026-12-24 approved: intent and acceptance (5 items) by hyeonjun
- 2026-12-24 review: code 2 reviewers, 11 findings (8 fixed)
- 2026-12-24 이름 규칙과 용어집 구현 → 5개 항목 실패 → VERIFIED (human interventions: 1, 보호 파일 패치 적용)
- 2026-12-24 approval: 보호 파일 패치 적용 by hyeonjun
- 2026-12-24 self-correct: nothing due
- 2026-12-24 re-review: CLEAR (content:9080453da4f2) (#125 위로 옮긴 뒤)
- 2026-12-24 re-review: CLEAR (content:6678ebeda0eb) (#122 위의 새 브랜치로 옮긴 뒤)
- 2026-12-29 task: T-103
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: normal — 설치 코드, 설정, 서버 틀, 참고 문서, 스킬을 함께 바꾸고 고른 구조는 만든 프로젝트에 오래 남음
- 2026-12-29 decision: 고른 구조는 `apps`의 서버 앱에 `structure`로 적음 — `stack`과 `apps`는 함께 쓸 수 없고(0048) 앱마다 적을 수 있음 (by 자율 작업)
- 2026-12-29 decision: 만들 때 고른 구조의 지침과 검사만 넣음 — 다른 구조의 글이 없으면 섞일 수 없음 (by 자율 작업)
- 2026-12-29 decision: 두 구조의 공통 규칙은 한 벌만 두고 역할별은 자리와 정확한 문장만 표로 바꿈, 구조를 설명하는 지침(예시 폴더, 저장소)은 역할별 것을 통째로 따로 씀 — 공통 규칙이 갈라지지 않고, 구조 지침은 저장소에서 그대로 읽힘. T-104(핵심과 연결 분리)는 이 표에 억지로 맞추지 않고 따로 판단 (by 자율 작업)
- 2026-12-29 decision: 폴더 검사는 폴더의 모양과 네 역할의 자리까지, import 방향은 T-104 — 모양만 보면 `domain/`에 둔 컨트롤러가 통과함 (by 자율 작업)
- 2026-12-29 decision: 답이 없으면 새 프로젝트만 `feature-layered`로 적음 — 고른 것이 남고 옛 프로젝트는 그대로 (by 자율 작업)
- 2026-12-29 decision: T-103의 완료 기준은 3개 — 한 기능은 10개까지라 T-104에 2개를 남김 (by 자율 작업)
- 2026-12-29 decision: `support/`에도 컨트롤러, 서비스, 엔티티, 저장소는 둘 수 없게 함 — 비워 두면 구조를 피하는 자리가 됨 (by 자율 작업)
- 2026-12-29 decision: `examples/example-domain/backend`의 검사 사본은 그대로 둠 — 만든 프로젝트에 들어가지 않는 예시이고 이 작업의 기준에 없음 (by 자율 작업)
- 2026-12-29 review: plan 1 reviewers, 11 findings (11 fixed)
- 2026-12-29 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-29 red: 새 기준 3개 모두 실패 확인 — `structure-folders-checked`는 `FeatureLayered`, `Layered` 검사가 없어 컴파일 실패, `structure-chosen`은 답 파일과 설정에 `structure`가 없음, `structure-absent-unchanged`는 역할별 프로젝트를 만들 수 없고 앱 목록에 구조가 안 보임. 연결한 프로젝트를 보는 단계는 지금도 통과함(회귀 확인용)
- 2026-12-29 폴더 구조 설정, 역할별 구조, 폴더 검사 구현 → 새 기준 3개와 전에 있던 5개의 명령 통과. 역할별로 만든 프로젝트에서 서버 테스트를 실제로 돌림 (human interventions: 0)
- 2026-12-29 구현하며 고친 것: Konsist의 부모 이름은 `JpaRepository<OrderEntity, Long>`처럼 타입까지 나와 `<` 앞만 봄. `support/` 문장은 `stack-neutral-guidance`의 rule-map이 글자까지 보므로 그대로 두고 새 문장을 뒤에 붙임
- 2026-12-29 self-correct: nothing due
- 2026-12-29 확인 못 함: `scripts/verify`와 테스트 전체는 돌리지 않음(CI가 돌림). 코드 검토와 판정도 이 세션에서 하지 않음
