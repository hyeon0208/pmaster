# 읽기 전용 파일이 있어도 테스트의 복사본을 쓸 수 있게 하기 (read-only-copy) intent

- 상태: 자율 작업이 정함 (2026-12-23, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-112, 자율 작업 FINAL-FIX)
- 계기: 자율 작업 20261223-024125의 최종 점검이 `8041fb0`에서 NOT VERIFIED. 같은 커밋의 CI는 통과했다.

## 무엇이 잘못됐나

실패한 것은 `closure-by-running: every file the hooks, git hooks and checks load …` 하나다(`check root-test-scripts`와 `acceptance protected-table/closure-by-running`이 같은 테스트를 돌린다). 로그의 오류는 임시 복사본의 `workflow.config.json`을 쓰다 난 `EACCES: permission denied`.

1. 자율 작업은 시작할 때 검사 도구와 설정을 읽기 전용으로 복사해 둔다(`scripts/lib/auto/freeze.mjs`).
2. 고정 검사(`frozenChecks`)는 그 `workflow.config.json`을 검사할 폴더에 덮어쓴다. `cpSync`는 권한도 옮겨서 이 파일만 읽기 전용이 된다.
3. 테스트 도우미 `copyRepo`(`scripts/test/loaded-files.mjs`)도 `cpSync`로 복사해 복사본의 설정이 읽기 전용이 되고, 바로 뒤에 그 파일을 고쳐 쓰다가 실패한다.

보통의 checkout과 CI에서는 파일이 쓰기 가능이라 드러나지 않는다. 이번 실행의 작업(T-081, T-085, T-077)이 만든 문제가 아니다.

## 고침

`copyRepo`가 복사한 파일마다 주인의 쓰기 권한을 더한다. 이 복사본은 테스트가 고쳐 쓰려고 만드는 것이라 원본의 권한에 기대면 안 된다. 실행 권한은 그대로 둔다.

## 범위 밖

- 고정 검사가 검사할 폴더에 읽기 전용 설정을 남기는 것: TASKS.md T-113.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 실행기(`frozenChecks`)가 아니라 테스트 도우미를 고침: 도는 중인 실행기는 시작할 때의 코드를 쓰므로 실행기를 고쳐도 이번 실행의 최종 점검에는 반영되지 않고, 머지를 판정하는 코드라 따로 검토할 일이다

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
