---
description: Read when you wonder why the service wiki has a folder per kind of page, why the docs index moved to docs/wiki/index.md, why an update stops at a project's own docs/wiki/, or want to change any of these.
---
# 0030 서비스 위키는 종류별 폴더와 목차 하나로 둔다

- 날짜: 2026-12-25
- Status: accepted by 자율 작업 (not reviewed by a person). 종류별 폴더 일곱 개와 목차 합치기는 hyeonjun이 기획에서 승인함(2026-12-25, `product/features/service-wiki/intent.md`). 나머지는 자율 작업이 정함
- 기능: `product/features/wiki-frame/` (TASKS.md T-139)

## 맥락

지금 모습은 `docs/topics/`의 문서 4개와 기능 폴더 약 65개에 흩어져 있다. 이것을 주제별 페이지로 옮기기 전에 폴더, 목차, 페이지 규칙, 읽기 강제 장치가 있어야 한다. 목차는 `docs/INDEX.md`에 있었다.

## 선택지

| 항목 | 고른 것 | 버린 것과 이유 |
|---|---|---|
| 목차 | `docs/wiki/index.md` 하나. pmaster가 만든 옛 목차는 지움 | 옛 자리에 두기: 위키와 목차가 떨어짐. 둘 다 두기: 어디를 볼지 헷갈림 |
| 한 줄 설명의 언어 | 위키 페이지만 문서 언어 | 결정 기록까지 바꾸기: 승인된 기록 28개를 사람 없이 고치게 됨 |
| 세션 시작 목록 | `paths`가 있는 위키 페이지와 목차 한 줄 | 모든 페이지: 페이지가 늘수록 매 세션이 길어짐 |
| `paths` | 없어도 됨. 적었는데 읽을 수 없으면 실패 | 꼭 적기: 정책과 배운 점은 코드 하나에 묶이지 않음 |
| 프로젝트가 만든 `docs/wiki/` | 업데이트를 미리보기에서 멈춤 | 위키만 끄고 업데이트하기: 두 방식을 계속 지원해야 함 |

## 결정

- 페이지는 `docs/wiki/<종류>/<이름>.md`에 둔다. 종류는 policy, features, screens, architecture, operations, decisions, lessons이고, 더 깊은 폴더는 없다. 규칙은 `docs/wiki/README.md`에 있다.
- 목차는 `writeIndex` 한 곳에서 만들고 옮긴다. 옛 목차와 옛 규칙 문서의 pmaster 표시도 계속 알아본다. 옮기는 도중에 문서 검사와 읽기 강제가 꺼지지 않게 하기 위해서다.
- `docs/topics/`는 비워질 때까지 전처럼 읽고 검사한다.
- 프로젝트에는 `docs/wiki/README.md`만 넣는다. 위키 페이지는 pmaster 자신의 이야기다.

## 결과

- 주제 문서를 위키로 옮길 때 `paths`를 빠뜨려도 검사가 실패하지 않는다. 옮기는 작업(T-137, T-142)이 원래 `paths`와 대조한다.
- 자기 `docs/wiki/`가 있는 프로젝트는 폴더 이름을 바꿀 때까지 보안 수정이 든 업데이트도 받지 못한다. 실제로 막히는 프로젝트가 나오면 다시 정한다.
- 자기가 고친 옛 목차 도구를 남긴 프로젝트의 목차는 옛 자리에 하나만 있다.
