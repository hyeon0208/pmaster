# 동작 방식
<!-- updated: 2026-12-10 -->

언어: [English](how-it-works.md) | 한국어 | [中文](how-it-works.zh.md)

## 흐름

프로젝트는 `scripts/pmx-init` 또는 `/pmx-start`로 시작한다(이미 있는 프로젝트는 `scripts/pmx-init --adopt`로 연결하고, 그 `checks`가 기본 백엔드·프론트 검사를 대신한다). 답은 `pmx-init.answers.json`과 `workflow.config.json`에 남는다. 기능마다 `pmx-plan`으로 기획하고(사람이 intent와 수용 기준 승인), `pmx-run`이 `SKILLS.md`에서 단계 스킬을 골라 구현한다. 작업이 여러 개로 나뉘면 `scripts/pmx-session plan`이 동시에 해도 되는 작업(서로 의존하지 않고, 같은 파일을 고치지 않고, 기능이 다른 작업)을 보여 준다. 사람이 병렬과 순차 중 고르면, `scripts/pmx-session open`이 병렬 작업마다 worktree와 새 터미널 세션을 열고 짧은 인계 파일부터 읽게 한다.

## 검사와 verify

`scripts/verify`는 판정 하나를 낸다: VERIFIED(exit 0), NOT VERIFIED(1), INCONCLUSIVE(2, 도구 문제나 flaky 통과). 작업 트리를 기준 브랜치(`git.mergeInto`: `main`, team 모드면 `dev`)와의 merge-base와 비교해 다음을 돌린다.

| 무엇 | 실패 조건 |
|---|---|
| 바뀐 경로의 검사(백엔드 테스트, 프론트 검사, 루트 스크립트 테스트, 설정·문서 검사, 레퍼런스 버전, Terraform, 비밀값). `--all`이면 모든 검사 | 검사가 실패 |
| 진행 중 작업의 acceptance 항목(`product/features/<기능>/acceptance.json`) | 항목의 `verify` 명령이 실패 |
| red 검사 | 새 항목이 그 항목을 추가한 커밋에서 이미 통과. 커밋 전(`git.autoCommit` false)에는 같은 테스트로 실패를 본 verify 실행 없이 통과(기준과 테스트가 코드보다 먼저) |
| 승인된 기준 | 기준 브랜치에 있는 항목을 바꾸거나 지움 |
| 테스트 수 | 테스트 파일의 테스트가 기준보다 적거나 skip이 많음 |

결과와 로그는 `.pmaster/evidence/<기능>/<실행>/`에 남는다. `scripts/audit-run`은 따로 테스트에서 지워진 단언, `expect(1).toBe(1)` 같은 빈 검사, 바뀐 보호 경로를 찾는다. CI는 pull request마다 둘을 다시 돌린다.

Stop hook은 verify가 실패하는 동안 agent가 멈추지 못하게 `maxIterations`번까지 막는다. 같은 실패가 `maxSameFailure`번 반복되면 agent는 멈추고 시도 내용을 `progress.md`에 적는다.

## agent와 판정자

자가 교정: `scripts/verify`가 실패마다 메인 checkout의 `.pmaster/mistakes.jsonl`에 작업과 실패 시그니처당 한 줄을 적는다(red 단계, detached HEAD, CI에서는 적지 않음. INCONCLUSIVE·flaky는 실수로 적지 않고 STOP은 적음). 같은 시그니처가 서로 다른 작업 `selfCorrect.threshold`개에서 실패하거나 사람이 계속 지킬 규칙을 말하면, `pmx-correct` 스킬(pmx-run 6절, 기능 커밋과 judge 뒤)이 검사나 안내 한 줄로 바꾼다. 새 검사는 `scripts/prove-check`로 증명한다(기준에서 통과, 재현만으로 통과, 둘을 합치면 실패). 보호 경로 변경은 사람이 `! git apply`로 적용하는 패치로 남고, agent가 적용하려 하면 guard가 막는다. 변경은 별도 `chore(correct)` 커밋으로 들어가고 judge가 다시 본다.

## 설정

[configuration.md](configuration.md)를 본다.
