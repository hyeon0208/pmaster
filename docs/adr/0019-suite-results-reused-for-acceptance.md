---
description: Read when you wonder why an acceptance item in pmaster says it used the test suite's result, when verify runs it anyway, or why the example-domain and pmx-init checks are in projects.yml.
---
# 0019 전체 테스트가 통과시킨 완료 기준은 다시 돌리지 않는다

- 날짜: 2026-12-22
- Status: accepted by hyeonjun
- 기능: `product/features/ci-speed/` (TASKS.md T-075)

## 맥락

CI의 `scripts/verify --all`은 전체 스크립트 테스트를 돌린 뒤 완료 기준 약 200개를 하나씩 또 돌렸다. 그중 190개쯤은 방금 돈 테스트를 이름으로 골라 다시 돌리는 명령이다. 예제 프로젝트와 pmx-init 검사는 본 검사와 상관이 없는데도 그 뒤에 차례로 돌았다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 그대로 두고 더 많이 동시에 돌림 | 단순함 | 같은 테스트를 계속 두 번 돌림 |
| 완료 기준의 명령을 고침 | 검사 코드가 그대로 | 승인된 기준 200개를 바꿔야 함 |
| 전체 테스트의 결과를 재사용 | 기준은 그대로이고 겹치는 일만 사라짐 | 무엇이 확실한 통과인지 가려야 함 |

## 결정

전체 테스트가 통과했을 때 테스트 파일과 이름별 결과를 적고, `node --test [--test-name-pattern '…'] <파일>` 모양 그대로인 명령만 그 결과를 쓴다. 가리키는 테스트가 파일마다 하나 이상 있고 모두 통과했을 때만이다. 그 밖에는 모두 직접 돌린다. main에 없던 새 기준은 언제나 직접 돌린다.

통과 기록을 만드는 파일(`package.json`, `.npmrc`, `scripts/lib/verify/suite-report.mjs`)을 바꾼 변경에서는 재사용하지 않는다. "Verify (base checks)"는 main의 스크립트로 PR의 파일을 검사하는데, 이 파일들은 PR의 것이라 스스로 통과했다고 적을 수 있기 때문이다. 파일을 다른 곳으로 옮긴 것도 바꾼 것으로 본다. 테스트도 이 목록에 줄을 덧붙일 수 있으므로, 가리키는 테스트 파일이 실제로 있어야 한다.

예제와 pmx-init 검사는 `.github/workflows/projects.yml`의 두 작업으로 옮긴다. `ci.yml`은 다른 프로젝트로 복사되므로 pmaster에만 필요한 작업을 넣지 않는다.

## 결과

- 두 CI 검사 작업 모두 같은 테스트를 한 번만 돌린다. 재사용한 기준은 `result.json`에 `from`으로 남는다.
- "Verify (base checks)"도 기준 명령을 따로 돌리지 않는 일이 많아진다. 테스트 자체는 전체 테스트에서 그 작업 안에서 돈다.
- 새 두 작업이 실패해도 GitHub는 사람이 main 보호 설정의 필수 검사에 이름을 넣어야 머지를 막는다. 자율 작업은 이름과 상관없이 모든 검사가 통과해야 머지한다.
- 혼자 돌리면 실패하지만 다른 테스트와 함께 돌면 통과하는 테스트는 main에 들어간 뒤로는 드러나지 않을 수 있다. 처음 들어갈 때는 직접 돌려 확인한다.
