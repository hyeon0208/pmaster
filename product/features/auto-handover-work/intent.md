# 하던 일 넘기기(auto-handover-work) intent

- 상태: 승인(hyeonjun, 2026-12-27). 작업: T-211. 전체 기획: [`auto-handover`](../auto-handover/intent.md). 이 문서와 다르면 전체 기획이 맞다.

## 한 장 요약
- 무엇·누구: 말로 맡긴 자율 작업이 하던 브랜치에서 이어지고, 폴더가 지저분해도 시작하고, 이미 도는 자율 작업이 있으면 그 뒤에 이어서 한다.
- 성공 기준: `approved-criteria.json`의 3개(`carry-branch`, `carry-clean`, `queue-next`)
- AI가 혼자 정한 것, ⚠ 되돌리기 어려운 결정: 전체 기획의 절과 같음

## 승인된 완료 기준을 쓰는 법
기준은 사람이 이미 승인했다. 구현을 시작할 때 `approved-criteria.json`을 `acceptance.json`으로 이름만 바꾸고(`git mv`) 실패하는 테스트와 함께 커밋한다. 글자를 고치지 않는다. 지킬 수 없는 기준이 있으면 고치지 말고 멈춰 까닭을 알린다. 이름을 나눠 둔 까닭: `acceptance.json`이 구현보다 먼저 main에 있으면 `scripts/verify`가 실패한다.

## 범위 밖
전체 기획의 "범위 밖"과 T-210의 일.

## 용어
전체 기획의 용어를 따른다.

Glossary: T-210

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
전체 기획의 같은 절을 따른다. 더한 것 없음.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
전체 기획의 같은 절을 따른다. 더한 것 없음.
