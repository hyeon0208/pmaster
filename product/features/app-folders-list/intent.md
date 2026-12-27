# 앱 목록과 그것을 읽는 검사, 스킬(app-folders-list) intent

- 상태: 승인(hyeonjun, 2026-12-27). 작업: T-188. 전체 기획: [`app-folders`](../app-folders/intent.md). 이 문서와 다르면 전체 기획이 맞다.

## 한 장 요약
- 무엇·누구: `workflow.config.json`의 `apps` 목록을 만들고, 검사와 검토와 스킬이 폴더를 짐작하지 않고 `scripts/lib/apps.mjs`로 앱과 디자인 폴더를 찾게 한다. 이미 있는 프로젝트에서 폴더와 검사 이름은 그대로다.
- 성공 기준: `approved-criteria.json`의 4개(`app-config`, `app-checks`, `app-readers`, `app-skills`)
- AI가 혼자 정한 것, ⚠ 되돌리기 어려운 결정: 전체 기획의 절과 같음

## 승인된 완료 기준을 쓰는 법
기준은 사람이 이미 승인했다. 구현을 시작할 때 `approved-criteria.json`을 `acceptance.json`으로 이름만 바꾸고(`git mv`) 실패하는 테스트와 함께 커밋한다. 글자를 고치지 않는다. 지킬 수 없는 기준이 있으면 고치지 말고 멈춰 까닭을 알린다. 이름을 나눠 둔 까닭: `acceptance.json`이 구현보다 먼저 main에 있으면 `scripts/verify`가 실패한다.

## 다른 조각과의 약속
없음. 뒤의 두 작업이 이 작업의 `scripts/lib/apps.mjs`와 설정 모양을 쓴다.

## 범위 밖
전체 기획의 "범위 밖"과 다른 두 조각의 일.

## 용어
| 용어 | 코드 이름 | 쉬운 설명 |
|---|---|---|
| 앱 | `app` | 따로 배포하는 것 하나. 웹 화면, 서버, 모바일 앱 |
| 역할 | `role` | 앱이 맡는 일. 화면(`screen`)이나 서버(`server`), 또는 둘 다 |

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
전체 기획의 같은 절을 따른다. 더한 것 없음.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
전체 기획의 세 가지(설정은 `apps`만, 디자인은 맨 위 `design/`, 옛 프로젝트의 설정은 바꾸지 않음)를 따른다. 모두 hyeonjun이 2026-12-27에 확인함.
