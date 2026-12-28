---
description: Read when you wonder why pmaster's CI runs the script tests in four jobs, why verify says it did not run the suite or that it did not use the parts, or why a new commit stops the CI of the one before it.
---
# 0055 CI는 전체 스크립트 테스트를 4대로 나눠 한 번만 돌린다

- 날짜: 2026-12-28
- Status: accepted by hyeonjun
- 기능: `product/features/ci-in-parts/` (TASKS.md T-230)
- 0019의 "두 CI 검사 작업 모두 같은 테스트를 한 번만 돌린다"를 바꾼다: 이제 PR마다 한 번 돌고 두 작업이 그 결과를 함께 쓴다. 0019의 나머지는 그대로다

## 맥락

PR의 CI는 19~24분이었고 그중 16분 36초가 전체 스크립트 테스트였다(2026-12-28). `Verify (scripts/verify)`와 `Verify (base checks)`가 같은 테스트를 따로 한 번씩 돌렸다. 자율 작업은 고칠 때마다 이만큼 기다렸다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 그대로 둠 | 단순함 | 고칠 때마다 20분 안팎을 기다림 |
| 두 작업이 각각 4대로 나눠 돌림 | PR마다 두 번 도는 것이 남음 | PR 하나가 컴퓨터 8대를 써서 GitHub의 무료 한도(동시에 20개)에 걸리기 쉬움 |
| **4대가 한 번 돌리고 두 작업이 결과를 씀** | 가장 짧음 | 가끔만 실패하는 테스트를 PR에서 만날 기회가 줄어듦. 다른 컴퓨터의 결과를 믿는 규칙이 필요함 |

## 결정

`ci.yml`의 `tests` 작업 4개가 Node의 `--test-shard`로 테스트 파일을 나눠 돌리고(`suite-part.mjs`), 무엇이 통과했는지와 어느 파일 내용(git tree)으로 돌았는지를 올린다. 두 판정 작업은 그것을 받아 `PMX_VERIFY_SUITE_PARTS`로 `scripts/verify`에 알린다.

verify는 확실한 것만 쓴다(`suite-parts.mjs`). 결과 파일은 테스트가 고쳐 쓸 수 있으므로, 통과는 GitHub가 말하는 `tests` 작업의 결과(`PMX_VERIFY_SUITE_ENDED`)가 성공일 때만 받는다.

| 받은 것 | verify |
|---|---|
| GitHub가 `tests`가 성공했다고 하고, 모든 몫이 한 번씩 있고, 통과로 끝났고, 같은 파일 내용이고, 테스트 파일마다 통과한 기록이 있음 | 다시 돌리지 않고 씀. 보고에 그렇다고 적음 |
| 같은 파일 내용에서 실패했다는 몫이 하나라도 있음 | 다시 돌리지 않고 NOT VERIFIED. 테스트 이름을 알림 |
| 그 밖의 모든 것, GitHub Actions 밖 | 전처럼 직접 돌림. 받은 것을 쓰지 않은 까닭을 적음 |
| 결과를 만드는 파일(`package.json`, `.npmrc`, `ci.yml`, `suite-report.mjs`, `suite-part.mjs`)을 바꾼 변경 | 직접 돌림. 그 변경이 통과를 스스로 적을 수 있기 때문. 두 스크립트는 Node에 들어 있는 모듈만 불러 씀 |

한 몫은 20분에 끊는다. 결과가 없으므로 판정 작업이 직접 돌리고, verify의 제한이 멈춘 프로세스의 이름을 알린다.

판정 작업은 `!cancelled()`로 시작한다. 몫이 실패했다고 건너뛰면 GitHub는 건너뛴 검사를 통과로 센다.

다른 컴퓨터의 결과로 얻은 VERIFIED는 Stop hook이 믿는 `last-verified.json`에 남기지 않고, `scripts/land`는 verify에 결과 폴더를 넘기지 않는다. GitHub Actions라는 표시는 누구나 켤 수 있기 때문이다.

같은 PR에 새 커밋이 오면 앞 커밋의 CI를 멈춘다(`ci.yml`, `projects.yml`의 `concurrency`). main의 실행은 묶는 이름이 실행마다 달라 멈추지 않는다.

연결한 프로젝트로 가는 CI 파일에는 이 가운데 아무것도 넣지 않는다. 그런 프로젝트의 테스트는 짧고, 파일 맨 위나 작업의 머리를 바꾸면 `/pmx-update`가 검사가 약해지는 변경으로 보고 사람의 승인을 따로 받는다. 이를 위해 `# pmx-init:` 표시가 작업이나 `env:` 덩어리 전체를 빼고(`pmaster-only`), 한 줄의 값을 다른 값으로 바꿀 수 있다(`elsewhere`).

## 결과

- 4대인 까닭: 지난 CI의 파일별 시간으로 셈하면 가장 늦은 대가 356초이고, 가장 긴 파일 하나가 337초라 더 늘려도 거의 줄지 않는다. 더 줄이려면 그 파일을 쪼갠다. 실제 GitHub에서 처음 돌렸을 때(2026-12-28, PR #219)는 195초, 321초, 205초, 586초였다: 셈보다 고르지 않으므로 나누는 법을 고치면 더 줄일 수 있다.
- 결과를 만드는 파일을 바꾼 PR은 전보다 오래 걸린다: 4대를 기다린 뒤 판정 작업이 다시 모두 돌린다.
- 가끔만 실패하는 테스트가 PR에서 한 번 통과하면 그대로 들어갈 수 있다. main의 CI가 한 번 더 돌린다.
- 전에는 실패한 전체 테스트를 verify가 한 번 더 돌려, 두 번째에 통과하면 가끔만 실패하는 것(flaky, INCONCLUSIVE)으로 구분했다. 이제 몫이 실패하면 다시 돌리지 않으므로 이 구분 없이 NOT VERIFIED다. 어느 쪽도 통과가 아니어서 머지 조건은 같다.
