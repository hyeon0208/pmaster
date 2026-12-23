# pmaster 폴더 정리(scripts-folders) intent

- 상태: 기획 승인(hyeonjun, 2026-12-23). 완료 기준 파일(`acceptance.json`)은 작업을 시작할 때 그 작업의 성공 기준만으로 만든다(번호가 적힌 기준은 그 작업의 것). 구현보다 먼저 main에 넣으면 main의 검사가 실패하기 때문이다.

## 한 장 요약
- 무엇·누구: pmaster를 들여다보는 사람이 폴더 이름만 보고 어디에 무엇이 있는지 안다.
- 성공 기준:
  1. `scripts/lib` 바로 아래에 파일이 없고 모두 아래 표의 폴더에 있다.
  2. 폴더마다 한 줄 설명이 있고 `scripts/README.md`에서 한눈에 보인다.
  3. `scripts/verify` 같은 명령 이름과 쓰는 법은 바뀌지 않는다.
  4. v2.0.0 프로젝트가 `/pmx-update`로 새 배치를 받은 뒤 hook과 `scripts/verify`가 동작한다.
  5. 옮긴 파일마다 보호 여부와 ⚠ 표시가 옮기기 전과 같다.
  6. 경로 글자로 판단하는 검사가 새 자리에서도 막는다: guard의 실행기 알아보기, 리더의 권한, 서명 열쇠 변경 알림, "영어로만" 문서 검사. 어긴 입력마다 테스트가 있다.
  7. v2.0.0에서 새 버전 미리보기를 하면 이동 때문에 생긴 약화 경고(WEAKER)가 0줄이다.
  8. `.claude/settings.json`, `.githooks/`, `package.json`을 고쳐 쓰던 프로젝트도 업데이트 뒤 안전장치가 꺼지지 않는다.
  9. v2.0.0의 업데이트 시작기로 불러도 새 업데이트 코드가 실제로 돈다.
  10. pmaster에만 있는 코드가 새 프로젝트에 들어가지 않는다.
- 결정표:

  | 항목 | 결정 | 근거 |
  |---|---|---|
  | 폴더 이름 | 아래 표 | 사용자 결정 2026-12-23 |
  | 명령 이름 | 그대로 | 사용자 결정 2026-12-23 |
  | 하는 때 | `scripts/lib`를 고치는 PR과 실행이 없을 때 | 충돌을 피함 |
- AI가 혼자 정한 것: 2개 (아래 절)
- ⚠ 되돌리기 어려운 결정: 1개 (아래 절)

인터뷰 생략: 사용자가 대화에서 문제, 원하는 모습, 선택을 직접 말함(2026-12-23).

## 무엇
`scripts/` 바로 아래는 직접 실행하는 명령이고 `scripts/lib/`은 그 명령이 안에서 쓰는 코드다.

| 새 폴더 | 하는 일 | 옮길 것 |
|---|---|---|
| `safety/` | 위험한 행동 막기 | guard, plan-gate, protected-ask, protected-paths, env-files |
| `task-progress/` | 작업 상태, 이어 하기 | active-record, stage-line, status, status-cli, status-command, task-records, task-state |
| `completion-guard/` | 끝났는지 검사 | verify/, audit/, stop-hook, gradle-versions |
| `review/` | 검토 | review/, cross-review |
| `open-pr/` | PR 올리기 | land, pr-body |
| `parallel-work/` | 병렬 작업 | session, terminals/ |
| `auto-work/` | 자율 작업 | auto/ |
| `new-project/` | 새 프로젝트 만들기, 연결 (새 프로젝트에는 넣지 않음) | install/ 전체(update, old-plan 포함) |
| `update-pmaster/` | pmaster 업데이트 | update/ |
| `learn-from-mistakes/` | 실수를 검사로 바꾸기 | mistakes, prove-check |
| `doc-guard/` | 문서 검사 | docs-guard, docs-index |
| `settings/` | 설정 | git-config, pmx-config, json-schema, skills-hook, state-file |

## 왜
`scripts/lib` 바로 아래에 하는 일이 다른 파일 27개가 섞여 있어 찾기 어렵다.

## 범위 밖
- 코드 동작 바꾸기: 옮기기와 경로 고치기만. 업데이트가 옮긴 파일을 알아보는 것만 예외
- `docs/`, `product/`, `examples/` 정리
- 테스트 파일 정리(경로만 고침)

## 용어
없음

## 결정
- `.claude/settings.json`의 hook 경로 11곳과 `.github/`는 자율 작업도 고칠 수 없으므로 사람이 적용할 패치로 준비한다. 옮긴 코드와 같은 PR에 들어가야 hook이 끊기지 않는다.
- 옛 릴리스는 새 버전의 `scripts/lib/install/update.mjs`를 부른다. 그 자리에 넘겨주는 파일을 남긴다. 직접 실행될 때만 일하는 코드라 불러오기만 하면 아무 일도 안 하고 성공으로 끝나므로, `main()`을 부르고 그 결과로 끝내야 한다. 옛 릴리스를 구별하는 `--dump-plan` 글자도 있어야 한다.
- 업데이트에 "옛 경로 → 새 경로" 표를 둔다. 새 자리도 같은 보호를 받고 프로젝트가 고치지 않은 파일이면 약화가 아니라 이동으로 센다. 그러지 않으면 약 50줄의 경고에 진짜 약화가 묻힌다.
- hook이 부르는 7개 파일도 옛 자리에 넘겨주는 파일을 한 릴리스 동안 둔다. 고친 `.claude/settings.json`은 업데이트가 그대로 두므로, 옛 파일이 사라지면 guard가 조용히 꺼진다. 이 파일들은 성공 기준 1의 예외다.
- 배포에서 빼는 목록과 템플릿 경로는 옛 자리와 새 자리를 모두 안다(옛 릴리스를 읽을 때 필요).
- topic 문서의 `paths`, 보호 목록, CODEOWNERS, `.githooks/`의 경로도 함께 고친다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 한 PR로 옮김 (추정): 나누면 중간에 hook 경로를 여러 번 고쳐야 함
- T-058의 예외 목록은 새 폴더 이름으로만 바꾸고 결정은 그대로 둠 (추정)

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 연결된 프로젝트의 hook 경로 바뀜: 선택지 ⓐ 새 경로로 옮기고 옛 자리에 넘겨주는 파일을 한 릴리스 동안 둠 / ⓑ hook 파일은 계속 옛 자리에 둠, 고른 것(추천) ⓐ, 이유: 폴더가 깨끗해지고 고쳐 쓰던 프로젝트의 안전장치도 끊기지 않음, 바꿀 때 비용: 릴리스 뒤에는 큼, 확인: hyeonjun, 2026-12-23
