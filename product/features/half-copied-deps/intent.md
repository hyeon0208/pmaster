# 덜 복사된 node_modules 잡기 (half-copied-deps) intent

- 상태: 자율 작업이 정함 (2026-12-26, 사람 검토 없음)
- 종류: 버그 (TASKS.md T-098)
- 계기: T-085(`product/features/prove-install-failed/`)의 기획 검토에서 찾아 따로 남긴 문제.

## 무엇이 잘못됐나

`scripts/worktree-deps`는 작업 폴더에 `node_modules`를 복사할 때 세 가지 `cp`를 차례로 해 본다. 앞의 것이 실패하면 다음 것으로 넘어간다.

1. 앞의 `cp`가 일부만 복사하고 실패하면 `node_modules`가 남는다. 다음 `cp`는 이미 있는 폴더 **안에** 복사하므로 `node_modules/node_modules`가 되고, 스크립트는 "copied"와 0으로 끝난다. 재현함(2026-12-26).
2. 셋 다 실패하면 1로 끝나지만 덜 복사된 폴더가 남는다. 다시 실행하면 "has node_modules"와 0으로 끝난다.

둘 다 깨진 설치가 성공으로 보인다. `scripts/prove-check`는 설치가 실패한 폴더를 경우끼리 견주는데 이런 설치는 그 비교를 빠져나가므로, 도구가 없어서 난 실패를 검사가 잡은 것으로 셀 수 있다.

## 고침

`cp`가 실패할 때마다 그것이 남긴 `node_modules`를 바로 지운다. 지우지 못했으면 다음 `cp`를 하지 않고 실패로 끝낸다. 복사는 `node_modules`가 없던 폴더에만 하므로 지우는 것은 이 스크립트가 만든 것뿐이다.

## 범위 밖

- `npm ci`가 실패하고 남긴 `node_modules`. 늘 실패하는 postinstall도 폴더를 남기므로, T-085에서 남기고 이름만 말하기로 했다.
- 원본 `node_modules`가 이미 깨져 있는 것.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 마지막 `cp`가 실패했을 때 남은 것도 지움: TASKS.md에는 "다음 `cp` 전"만 있지만, 남기면 다음 실행에서 같은 문제가 난다

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
