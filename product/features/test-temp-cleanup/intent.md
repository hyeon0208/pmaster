# 테스트가 임시 폴더를 남기지 않게 (test-temp-cleanup) intent

- 상태: 승인됨 (2026-12-23)
- 계기: 임시 폴더에 pmaster 테스트가 만든 폴더 약 12만 7천 개(32GB)가 쌓임.

## 한 장 요약

- 무엇·누구: pmaster를 고치는 사람의 디스크가 테스트 때문에 차지 않는다.
- 성공 기준: `acceptance.json`의 2개.

## 무엇

T-070에서 `scripts/verify`가 돌린 명령은 스스로 치우게 됐지만, 테스트 파일을 따로 돌리면 그대로 남았다. 테스트 프로세스마다 전용 임시 폴더를 하나 주고 끝날 때 통째로 지운다.

## 범위 밖

- 이미 쌓인 폴더를 지우는 것: 사람이 한다.
- 강제로 끊긴(SIGKILL, SIGTERM) 테스트가 남기는 것.

## AI가 정한 가정
<!-- pmx:ai-assumptions -->

- 임시 폴더를 쓰는 테스트는 모두 `scripts/test/temp-dir.mjs`를 쓴다.

## 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->

- 없음
