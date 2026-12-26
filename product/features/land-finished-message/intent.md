# land가 끝난 작업의 커밋 메시지 찾기 (land-finished-message) intent

- 상태: 자율 작업이 정함 (2026-12-26, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-151)
- 계기: T-140의 시험에서 찾아 따로 남긴 문제.

## 무엇이 잘못됐나

`git.autoCommit`이 false이면 `scripts/land`는 커밋하지 않고 사람이 실행할 명령을 보여 준다. pmx-run은 land 전에 작업을 `Completed`로 옮기는데, 이때 land가 커밋 메시지를 찾지 못해 `<commit message>`를 보여 준다. 스테이지된 `TASKS.md`만 보는데 이 모드에서는 아무것도 스테이지하지 않기 때문이다.

같은 변경에서 `Planned`에 후속 작업을 적으면 `git.autoCommit`이 true여도 찾지 못한다. 더해진 줄이 둘이 되기 때문이다.

## 고침

마지막 커밋의 `TASKS.md`와 지금 파일을 견주어, 이번에 끝난 작업의 `commit:`을 쓴다. `git.autoCommit`이 true일 때는 스테이지하지 않은 변경이 있으면 land가 먼저 거절하므로 같은 규칙 하나로 된다.

끝난 작업이 둘 이상이거나 없으면 짐작하지 않고 전처럼 찾지 못했다고 말한다.

## 범위 밖

- 작업을 옮긴 `TASKS.md`를 이미 커밋한 뒤 남은 변경의 메시지. `--message`를 준다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 새로 적은 `Planned` 작업 줄 하나만 있을 때 그 메시지를 쓰지 않음: 아직 하지 않은 작업의 메시지라 틀린 커밋이 됨. `git.autoCommit`이 true일 때는 전에 썼음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
