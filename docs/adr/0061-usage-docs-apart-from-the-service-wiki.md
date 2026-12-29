---
description: Read when you wonder why how to use pmaster is in docs/pmaster/ and not in the service wiki, why a project gets it in one language and as a copy, or want to move it.
---
# 0061 pmaster 사용법은 서비스 위키와 따로 docs/pmaster/에, 프로젝트의 언어 하나로 둔다

- 날짜: 2026-12-29
- Status: accepted by 자율 작업 (not reviewed by a person). 두 위키를 나누고 사용법을 프로젝트에 사본으로 두는 큰 방향은 사람이 승인함(`product/features/service-wiki/intent.md`, 2026-12-25)
- 기능: `product/features/wiki-in-services/` (TASKS.md T-141)

## 맥락

새 프로젝트의 `docs/`에는 pmaster 설명(동작 방식, 설정, 파일 목록)과 그 서비스의 문서가 섞여 있었다. 설명은 영어와 고른 언어가 함께 들어갔고, 설정 문서는 영어뿐이었다. 연결한 프로젝트는 설정 문서 하나만 받았다. 서비스에 대해 물을 때와 pmaster 쓰는 법을 물을 때 찾을 곳이 다르다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 서비스 위키 안의 한 폴더 | 찾을 곳이 하나 | 서비스의 목차에 pmaster 이야기가 섞이고, 업데이트가 서비스의 문서 폴더에 씀 |
| `docs/pmaster/`에 세 언어 모두 | 원본 그대로 복사 | 읽지 않는 파일이 셋 중 둘. 스크립트와 스킬이 언어마다 다른 경로를 가리킴 |
| `docs/pmaster/`에 고른 언어 하나, 언어 표시 없는 이름 | 어느 프로젝트에서나 경로가 같음 | 넣을 때 이름과 링크를 바꿔야 함 |
| pmaster 저장소로 링크만 | 사본이 없음 | 프로젝트가 가진 버전과 설명이 어긋남 |

## 결정

- 원본은 pmaster의 `docs/pmaster/`에 영어, 한국어, 중국어로 둔다. 프로젝트는 `docsLanguage`의 것만 `README.md`, `how-it-works.md`, `configuration.md`, `documents.md`로 받는다.
- 새로 만든 프로젝트, 연결한 프로젝트, 자기 문서를 쓰는 프로젝트가 모두 받는다. 이 폴더는 pmaster의 것이라 업데이트가 새것으로 바꾼다.
- 서비스 위키의 목차에는 적지 않는다. 질문하는 스킬과 `AGENTS.md`가 두 곳을 질문의 종류로 나눠 가리킨다.
- 예전 자리의 파일을 프로젝트가 고쳤으면 업데이트가 지우지 않고 사람에게 묻는다.

## 결과

- 사용법 문서는 프로젝트가 받지 않는 파일(pmaster의 위키 페이지, 번호가 붙은 결정 기록)로 링크하지 않는다. `scripts/test/wiki-in-services.test.mjs`가 만든 프로젝트에서 모든 링크를 확인한다.
- 스크립트의 이름이나 동작이 바뀌면 세 언어의 사용법을 함께 고친다. 문서 검사는 제목, 표, 링크, 코드 블록의 수만 견준다.
