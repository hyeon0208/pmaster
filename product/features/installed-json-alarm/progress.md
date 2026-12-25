# installed-json-alarm 진행 기록

T-138: 설치 기록의 지문을 비밀값으로 잘못 잡는 문제.

- 2026-12-24 task: T-138
- 2026-12-24 reviewers: 1 (by hyeonjun)
- 2026-12-24 note: 기획만 함. 승인 전이라 테스트와 코드는 없음
- 2026-12-24 note: 견본 확인(main 95b503e, gitleaks 8.30.1): 새 프로젝트의 이력, 연결 브랜치, v2.0.0 프로젝트의 업데이트 기록에서 각각 generic-api-key 1건(`scripts/check-secrets` 줄). 업데이트는 계획이 만든 기록을 올려 두고 검사했고, 실제 반영(`--yes`)은 사람만 하므로 돌리지 않음
- 2026-12-24 review: plan 1 reviewers, 11 findings (9 fixed in the plan, 2 for the person)
- 2026-12-24 note: 번호는 T-132로 받았으나, 커밋 직전에 #128(T-106)의 브랜치가 T-132를 다른 작업에 써서 빈 번호 T-138로 바꿈. 브랜치 이름은 그대로
- 2026-12-24 approved: acceptance (bug, 3 items) by hyeonjun
- 2026-12-24 approval: 승인 요청(`installed-json-approval`)을 쉬운 말로 다시 설명받고 답함: "네". 승인된 것: 지문 앞에 `sha256:`을 붙이는 방법, 완료 기준 3개, 보호 파일 2개(`scripts/lib/install/install.mjs`, `scripts/lib/update/notice.mjs`), 다음 pmaster 릴리스는 이 작업 뒤로 함, 이미 막힌 프로젝트에는 고친 버전으로 다시 연결하라고 안내함
- 2026-12-24 21:30 지문을 `sha256:`을 붙여 적고 읽을 때 뗌 → 기준 3개 실패 → 기준 3개와 관련 테스트 99개 통과 (human interventions: 0)
- 2026-12-24 note: 테스트 밖의 견본 4개(새 프로젝트, 빈 프로젝트와 Next.js 앱의 연결, v2.0.0 프로젝트의 업데이트 기록)가 모두 `no leaks found`. 가짜 비밀값 5종은 견본 3개에서 모두 1건씩 잡힘. 연결한 견본의 `scripts/verify --all`이 VERIFIED(고치기 전에는 `secrets`에서 실패)
- 2026-12-24 review: code 1 reviewers, 1 findings (1 fixed in the docs)
- 2026-12-24 self-correct: nothing due
- 2026-12-24 re-review: CLEAR (content:9a7869f5f7ac)
- 2026-12-24 note: main이 #131로 바뀌어 한 번 맞춤. 겹친 것은 `TASKS.md`의 줄 자리뿐이라 T-133 줄을 한 줄 위로 옮겼고, 이 작업의 코드는 그대로. 다시 확인: `check:docs`, 관련 테스트 17개 통과
- 2026-12-24 re-review: CLEAR (content:9135c869dcbe)
- 2026-12-25 note: main이 #133, #134로 바뀌어 `TASKS.md`와 `CHANGELOG.md`에서 겹침. 이 작업의 줄 자리만 옮겨 맞췄고(T-133, T-138 줄, CHANGELOG 3줄) main의 줄과 이 작업의 코드는 그대로. 다시 확인: 관련 테스트 173개, `check:docs`, `check:config`, `audit-run` 통과
- 2026-12-25 re-review: CLEAR (content:f4ec3e1826ac)
