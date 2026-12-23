---
description: Read when you wonder why the pmx-init wizard's screen tool (@clack/core) is a copy in scripts/lib/install/screen/vendor/ and not a dependency, or want to update or replace it.
---
# 0023 설정 화면 도구는 저장소에 사본으로 둔다

- 날짜: 2026-12-23
- Status: accepted by hyeonjun
- 기능: `product/features/setup-wizard/` (TASKS.md T-101)

## 맥락

새 설정 화면은 키 입력과 화면 다시 그리기를 `@clack/core`(MIT)에 맡긴다. `scripts/pmx-init`은 pmaster를 clone한 뒤 아무것도 설치하지 않고 바로 실행하는 명령이다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 루트 `package.json` 의존성 | 업데이트가 쉬움 | 먼저 `npm ci`가 필요하고 새 프로젝트에도 딸려 감 |
| 버전을 정한 사본 | clone 뒤 바로 실행되고 새 프로젝트에 들어가지 않음 | 새 버전은 사람이 옮겨야 함 |

## 결정

버전을 정한 사본을 `scripts/lib/install/screen/vendor/`에 둔다: `@clack/core` 1.6.0과 그것이 쓰는 `fast-wrap-ansi` 0.2.4, `fast-string-width` 3.0.2, `fast-string-truncated-width` 3.0.3, `sisteransi` 2.0.1.

- npm에 올라온 파일에서 import 경로와 머리 주석만 바꾼다. 동작을 고쳐야 하면 사본이 아니라 `wizard.mjs`에서 한다.
- 라이선스는 `THIRD_PARTY_NOTICES.md`에 적는다.

## 결과

- 보안 수정이 나와도 저절로 들어오지 않는다. 새 버전은 같은 방법으로 파일을 바꾸고 `scripts/test/setup-wizard.test.mjs`를 돌린다.
- `THIRD_PARTY_NOTICES.md`는 새 프로젝트에도 복사되므로 거기 없는 도구의 안내도 함께 간다. 라이선스에는 문제가 없다.
- 바꾸는 비용은 작다. 사본을 부르는 곳은 `wizard.mjs`와 `frame.mjs`뿐이다.
