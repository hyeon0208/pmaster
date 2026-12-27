# 새 프로젝트를 `web/`, `backend/`, `design/`으로(app-folders-new) intent

- 상태: 승인(hyeonjun, 2026-12-27). 작업: T-207. 전체 기획: [`app-folders`](../app-folders/intent.md). 이 문서와 다르면 전체 기획이 맞다.

## 한 장 요약
- 무엇·누구: 새 프로젝트를 역할 이름의 폴더로 만들고, 설정 화면과 `/pmx-start`가 만들어질 폴더를 보여 준다. 옛 구조로 만든 프로젝트는 업데이트를 받아도 그대로다.
- 성공 기준: `approved-criteria.json`의 3개(`app-new`, `app-screen`, `app-update`)
- AI가 혼자 정한 것, ⚠ 되돌리기 어려운 결정: 전체 기획의 절과 같음

## 승인된 완료 기준을 쓰는 법
기준은 사람이 이미 승인했다. 구현을 시작할 때 `approved-criteria.json`을 `acceptance.json`으로 이름만 바꾸고(`git mv`) 실패하는 테스트와 함께 커밋한다. 글자를 고치지 않는다. 지킬 수 없는 기준이 있으면 고치지 말고 멈춰 까닭을 알린다. 이름을 나눠 둔 까닭: `acceptance.json`이 구현보다 먼저 main에 있으면 `scripts/verify`가 실패한다.

## 다른 조각과의 약속
T-188의 설정 모양과 `scripts/lib/apps.mjs`를 그대로 쓴다. `.github/workflows/projects.yml`은 `web/`과 `frontend/`를 모두 설치하도록 미리 고쳐 두므로 `.github/`는 고치지 않는다.

## 범위 밖
전체 기획의 "범위 밖"과 다른 두 조각의 일.

## 용어
| 용어 | 코드 이름 | 쉬운 설명 |
|---|---|---|
| 앱 | `app` | 따로 배포하는 것 하나. 웹 화면, 서버, 모바일 앱 |
| 역할 | `role` | 앱이 맡는 일. 화면(`screen`)이나 서버(`server`), 또는 둘 다 |

Glossary: T-188

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
전체 기획의 같은 절을 따른다. 더한 것 없음.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
전체 기획의 세 가지(설정은 `apps`만, 디자인은 맨 위 `design/`, 옛 프로젝트의 설정은 바꾸지 않음)를 따른다. 모두 hyeonjun이 2026-12-27에 확인함.
