---
description: Read when you wonder why the hashes in .pmaster/installed.json start with sha256:, why the secret check has no exception for that file, or want to change how the record is written.
---
# 0029 설치 기록의 지문에 `sha256:`을 붙여 적는다

- 날짜: 2026-12-24
- Status: accepted by hyeonjun
- 기능: `product/features/installed-json-alarm/` (TASKS.md T-138)

## 맥락

설치 기록(`.pmaster/installed.json`, `docs/adr/0009-update-record.md`)은 pmaster 파일마다 지문을 적는다. 그 가운데 `"scripts/check-secrets": "<64자 지문>"` 줄을 gitleaks의 기본 규칙 `generic-api-key`가 비밀값으로 본다. 이름에 `secret`이 있고 바로 뒤에 무작위에 가까운 긴 값이 오기 때문이다. 무작위 지문의 99.7%가 걸리므로 새 프로젝트의 첫 CI, 연결 PR, 그 스크립트가 바뀐 업데이트가 진짜 비밀값 없이 막혔다.

## 선택지

그 파일에 가짜 비밀값 5종을 넣고 찾는 수를 쟀다.

| 선택지 | 찾은 수 | 좋은 점 | 나쁜 점 |
|---|---|---|---|
| 지문 앞에 `sha256:` | 5 | 검사를 바꾸지 않음. 쓰는 곳과 읽는 곳이 한 군데씩 | 두 꼴을 계속 읽어야 함 |
| 기록의 구조를 바꿈(`"경로 지문"`의 목록) | 5 | 검사를 바꾸지 않음 | 읽는 코드를 더 많이 고침 |
| 검사 설정에 이 파일의 지문 꼴 줄만 예외 | 3 | 이력에 남은 옛 기록도 지나감 | 그 파일의 64자 16진수 비밀값을 놓침. 프로젝트의 `.gitleaks.toml`에 늘 끼워 넣어야 함 |
| 프로젝트마다 `.gitleaksignore`에 줄 번호로 예외 | 그 줄은 놓침 | 기록을 바꾸지 않음 | 업데이트로 줄이 밀리면 다시 걸림 |
| 파일을 통째로 뺌 | 0 | 가장 쉬움 | 그 파일의 비밀값을 하나도 못 찾음 |

## 결정

`files`와 `blocks`의 지문을 `sha256:<64자>`로 적는다. `:`이 값 안에 있어 규칙이 이름과 지문을 한 짝으로 보지 않는다. `readRecord`(`scripts/lib/update/notice.mjs`)가 이 머리말을 떼므로 나머지 코드는 전과 같은 값을 본다. 머리말이 없는 옛 꼴도 그대로 읽는다. 검사 규칙과 `scripts/check-secrets`는 바꾸지 않는다.

## 결과

- 연결한 프로젝트의 기록은 다음 업데이트 때 새 꼴로 다시 쓰인다. 릴리스에 나간 뒤에는 두 꼴을 계속 읽어야 한다.
- 이력에 남은 옛 기록은 이력 전체를 보는 검사에서 다시 걸린다. 새 꼴로 온 업데이트를 revert하면 옛 꼴의 줄이 새 커밋에 다시 들어가 PR과 push의 검사에도 걸린다.
- 이 꼴을 읽지 못하는 옛 업데이트 코드는 파일을 덮어쓰지 않고 고를 것으로 보인다. 업데이트는 늘 새 버전의 코드가 하므로 평소에는 만나지 않는다.
- gitleaks를 올릴 때 새 규칙이 이 꼴을 잡으면 `scripts/test/record-secret-scan.test.mjs`가 실패한다.
