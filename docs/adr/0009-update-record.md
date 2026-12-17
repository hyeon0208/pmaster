---
description: Read when you wonder why connected projects keep .pmaster/installed.json with a hash per pmaster file, why it is force-added to git, or want to change how pmx-update tells a project's own change from pmaster's.
---
# 0009 연결된 프로젝트는 pmaster 파일마다 지문을 남긴 기록으로 업데이트한다

- 날짜: 2026-12-17
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/pmx-update/` (TASKS.md T-018, intent의 ⚠ 되돌리기 어려운 결정 1)

## 맥락

pmx-init과 adopt는 pmaster 파일을 한 번 복사하고 끝이라, pmaster의 고침이 연결된 프로젝트에 가지 않았다. 업데이트가 프로젝트가 고친 파일을 덮어쓰지 않으려면 "pmaster가 마지막에 쓴 내용"을 알아야 한다. 승인된 intent는 기록 위치를 `.pmaster/installed.json`, Git에 커밋으로 추정했다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 파일·블록마다 sha256을 남긴 `.pmaster/installed.json`, `git add -f` | 고친 파일을 정확히 가림, 어느 프로젝트의 .gitignore도 안 바꿈, 커밋되어 리뷰에 보임 | 무시 폴더 안의 추적 파일이라 낯섦, 기록을 고치면 판단이 바뀜(사람 리뷰로 보임) |
| 버전 한 줄만 | 단순 | 고친 파일을 구분 못 함(intent가 버림) |
| `.pmaster/*` + `!.pmaster/installed.json`로 무시 규칙 변경 | 평범한 추적 | 모든 프로젝트 .gitignore를 바꿔야 하고, 하위 폴더 `.pmaster/` 무시가 깨짐 |
| 기록 대신 매번 옛 태그와 비교 | 기록 없음 | 어느 태그인지 짐작, 이름 바꾼 파일·변환한 파일에서 틀림 |

## 결정

`.pmaster/installed.json`에 `version`(그 커밋까지의 가장 새 릴리스 태그)·`commit`·`source`(https만)·`files`(pmaster 파일마다 sha256)·`blocks`(pmaster 블록마다 sha256)를 남기고 `git add -f`로 넣는다. pmx-init·adopt·pmx-update가 쓴다. 시계와 로컬 경로를 넣지 않아 같은 입력이면 같은 기록이다. 기록이 없는 예전 연결 프로젝트는 가장 가까운 태그를 보이고 사람이 `--base`로 확인한다.

## 결과

- 지문이 기록과 같은 파일만 바꾸거나 지우고, 다르면 고를 것으로 보인다(기본 그대로).
- keep한 파일도 기록에는 새 버전 지문을 적어 다음 업데이트에서도 프로젝트가 고친 파일로 보인다.
- 기록은 보호 경로가 아니다. 고친 기록은 커밋 리뷰에 보이고, 틀린 기록이 하는 일은 새 브랜치에 pmaster 원본을 쓰는 것뿐이다.
