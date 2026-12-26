---
description: Read when you wonder how /pmx-status and resume find a task on another branch, why the prompt hook writes a record in the git folder, or why stage-from-structured-records and model-free resume phrases were kept as they are.
---
# 0008 다른 브랜치의 진행 중 작업은 hook이 남긴 기록으로 찾는다

- 날짜: 2026-12-17
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/stage-records/` (TASKS.md T-025, T-017 검토 ④⑤⑥과 T-013 ④)

## 맥락

`/pmx-status`·세션 시작·"이어서 해줘"는 지금 브랜치에 진행 중 작업이 없으면(재시작 뒤 main 등) 로컬 브랜치 중 이름에 `T-…`가 있는 것을 최근 커밋 순으로 최대 30개 훑어, 그 브랜치의 TASKS.md에서 작업이 In Progress인지 봤다(브랜치마다 git 호출 2번). 이름 규칙을 따르지 않은 브랜치는 못 찾고 오래된 브랜치가 많으면 느리다. T-017 검토는 다른 설계 셋을 남겼다: ④ 단계를 바꾸는 도구가 작업 번호를 단 구조 기록을 쓰고 단계는 그것만 읽기, ⑤ 진행 중 작업과 브랜치를 기록, ⑥ 이어 하기 말 고르기를 hook에서 빼기. T-013 검토는 같은 실패 횟수를 보호된 `.pmaster/state/runs/`로 옮기는 안(④)을 남겼다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| ⑤ 매 입력 hook과 Stop hook이 git 공통 폴더에 작업마다 기록, 찾기는 기록만 봄 | 짐작이 없음, 이름 규칙 불필요, 모델 손일 없음, 같은 clone의 worktree끼리 공유 | 기록 전에 시작한 작업·다른 clone의 작업은 그 브랜치에서 한 번 입력하거나 멈춰야 보임, 작업을 시작한 첫 차례 도중의 강제 종료는 기록 없음 |
| ⑤ 기록, 없으면 예전 훑기 | 호환이 좋음 | 짐작 코드가 남음 |
| ⑤ pmx-run 1절에서 모델이 명령으로 기록, land가 지움(T-017 원안) | 쓰는 때가 분명 | 모델이 잊으면 기록 없음, 실행하는 곳이 둘 |
| ⑤ worktree의 `.pmaster/state/`에 기록 | 다른 상태 파일과 같은 곳 | 다른 worktree(pmx-session)의 작업을 main에서 못 찾아 지금보다 나빠짐 |
| ④ 단계 근거를 모두 구조 기록으로 | 형식이 정해짐 | ADR 0006이 버린 상태 파일 안. 커밋되지 않아 worktree·clone을 따라가지 않고 지우면 단계를 잃음. 쓰는 곳 다섯 곳을 바꿈 |
| ⑥ hook의 이어 하기 말 고르기 빼기 | 말 목록 관리가 사라짐 | ADR 0005(모델 없이 정해진 안내)와 다름. 이어 할 때마다 모델이 명령을 한 번 더 실행 |

## 결정

- ⑤를 한다. `scripts/lib/stage-line.mjs`(매 입력)와 `scripts/lib/stop-hook.mjs`(작업이 In Progress일 때 멈출 때마다)가 `scripts/lib/active-record.mjs`로 `<git 공통 폴더>/pmaster/active/<작업 번호>.json`(`id`, `branch`, `feature`, `at`)을 쓰고, `status.mjs`의 다른 브랜치 찾기는 이 기록만 본다. 쓰지 않는 때, 지우는 때, 거르는 규칙은 `docs/wiki/architecture/status-and-resume.md`에 둔다.
- 기록의 브랜치가 어느 worktree에 체크아웃되어 있으면 그 폴더의 TASKS.md를 디스크에서 읽는다(기획 중이라 In Progress 줄이 커밋되지 않은 작업, 1회차 검토). 기록 없이 `git worktree list`만으로 찾는 안은 같은 폴더에서 main으로 옮긴 경우(가장 흔한 경우)를 찾지 못해 기록과 함께 쓴다.
- 하위 프로젝트의 기록은 폴더(`prefix`)로 따로 둔다(같은 작업 번호가 겹치지 않게).
- 브랜치 이름 훑기는 뺀다. 기록이 없으면 안내하지 않는다(틀린 안내보다 안내 없음).
- land는 바꾸지 않는다. 반영된 작업의 기록은 읽을 때 걸러지고 main에서 입력하면 hook이 지운다.
- ④와 ⑥은 하지 않는다. ADR 0005·0006을 그대로 둔다.
- T-013 ④는 이번에 하지 않는다. 사람이 확인한 ADR 0004를 바꾸고 guard의 증거 보호와 STOP 횟수(안전장치)를 건드리므로 사람 확인 작업으로 TASKS.md에 남긴다.

## 이유

기록은 작업 브랜치에서 일하는 동안 hook이 저절로 남기므로 모델이 잊을 수 없고(입력 hook은 모델 차례 전에 돌아 한 번의 입력 안에서 시작한 작업을 놓치므로 Stop hook도 씀, 독립 검토의 지적), git 공통 폴더는 지금의 브랜치 훑기처럼 같은 clone의 모든 worktree에서 보인다. `scripts/pmx-auto decide`의 사용자·기술·위험 의견 모두 ⑤를 고르고 ④·⑥·T-013 ④를 하지 않기로 했다. 기술·위험 의견이 기록 위치(worktree가 아닌 저장소 단위)와 쓰지 않는 때(`auto/`, 분리된 HEAD, 자율 작업)를 더했다.

## 바꿀 때 비용

`scripts/lib/active-record.mjs`, `stage-line.mjs`·`stop-hook.mjs`의 쓰기 한 줄씩, `status.mjs`의 `elsewhere`와 그 테스트(`scripts/test/stage-records.test.mjs`)만 바꾸면 된다. 기록은 git 폴더 안의 임시 파일이라 지워도 안내만 사라진다. 다시 볼 조건: ④는 모델이 승인·판정 줄을 빠뜨리거나 틀려 단계가 틀린 일이 되풀이될 때, ⑥은 말 목록이 잘못 알아듣는 일이 잦을 때.
