# 보호 파일 목록을 표 하나에서 (protected-table) intent

- 상태: 자율 작업이 정함(2026-12-22). 2026-12-23 hyeonjun이 마무리하라고 정함(#81을 대신함)
- 계기: TASKS.md T-030 (T-024 검토의 설계 대안 ②③④)

## 한 장 요약

- 무엇·누구: pmaster의 안전장치를 고치는 사람이 보호 경로를 표의 한 줄로만 더하거나 바꾼다. CODEOWNERS 줄과 허락 창의 ⚠가 그 표와 어긋나지 않는다.
- 성공 기준: ① CODEOWNERS 줄은 표의 `owners` 칸에서 나오고(연결한 프로젝트의 `/scripts/` 펼치기만 예외), 경로 줄은 지금과 같다 ② 뜻이 빠진 정규식 목록(`PROTECTED`)이 없다 ③ 검사 장치를 실제로 돌려 불러온 파일을 기록하고, 하나라도 ⚠가 없으면 테스트가 실패한다.

| 항목 | 결정 | 근거 |
|---|---|---|
| ② 표의 칸 | `ask: false`가 아닌 행마다 `owners`(glob 목록), 필요하면 `needs`. `CODEOWNERS`는 `guard.mjs`에서 표의 순서대로 겹치지 않게 모음 | 새 행에 빠뜨리면 테스트가 잡음. 의견 셋 일치 |
| `acceptance.json` | 같은 표에 `guard: false` 행 하나. `protectedRow`가 맨 앞에서 뺌 | 검토만 받고 AI가 새 기준을 쓰는 파일. 다른 행에는 못 붙이게 테스트 |
| 만들어지는 글 | 경로 줄은 기준으로 고정. 머리말도 이번에는 그대로(기준에는 넣지 않음, T-059가 바꿈) | 업데이트가 빠진 줄을 약화로 셈. 자율 작업은 `.github/CODEOWNERS`를 못 고침 |
| ③ `PROTECTED` | 없앰. 테스트는 `isProtectedRel` | `top`·`adopted` 뜻이 빠져 잘못 쓰기 쉬움. 쓰는 곳은 테스트 하나 |
| ④ 실행 기록 | 소스 글 방식에 **더함**(합집합) | 작업 줄은 "대신"이지만, 한 번 실행은 그때 가지 않은 갈래를 못 보고(실측: `scripts/worktree-deps` 빠짐) 승인된 `core-closure` 기준("따라간 파일 전부")이 약해짐. 의견 셋 일치 |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

- `scripts/lib/protected-paths.mjs`: 행에 `owners`·`needs`, `acceptance.json` 행(`guard: false`). `protectedRow`는 `guard: false` 행을 보지 않는다. 표의 주석에 "보호 여부는 `re`가 아니라 `protectedRow`로 묻는다"를 적는다.
- `scripts/lib/guard.mjs`: `CODEOWNERS`를 표에서 만들고 `PROTECTED`를 없앤다. `codeownersText`의 연결한 프로젝트 규칙(`/scripts/` 대신 `/scripts/lib/`와 파일별 줄)과 `PMASTER_SCRIPTS` 다시 내보내기는 그대로.
- `scripts/test/protected-table.test.mjs`(새 기준)와 실행 기록 도우미 `scripts/test/loaded-files.mjs`: 임시 복사본(git에 없는 파일 포함, remote 없음, 가짜 `gh`·`gitleaks`, 임시 `HOME`·`PMX_AUTO_HOME`, `PMX_*`·`CLAUDE*` 없음)에서 입구를 돌린다. `.git`은 복사하지 않고 새로 `git init`하며 `GIT_*` 환경 변수를 지우고, 복사할 파일은 `git ls-files -co --exclude-standard`로 골라 무시되는 `.env`는 가지 않는다. 입구마다 꼭 불러오는 모듈을 적어 일찍 끝난 실행을 잡는다. Node는 `module.registerHooks`(Node 26에서 release candidate, 테스트에서만), 셸 스크립트는 PATH 앞에 둔 `bash`로 적는다. 복사본의 `package.json` 검사는 빈 명령이고 `TASKS.md`와 `product/features/`는 작은 작업 하나로 바꿔, 테스트가 자기를 다시 부르지 않으면서 verify와 Stop hook이 실제로 일한다. 입구마다 일을 한 흔적(검사 수 등)도 본다.
- `scripts/test/codeowners.test.mjs`: `PROTECTED` 단언 둘을 같은 뜻의 `isProtectedRel`로 바꾼다. 나머지는 그대로.
- 문서: `docs/topics/protected-approval.md`, `CHANGELOG.md`.

## 왜

같은 목록이 두 곳에 있으면 보호 경로를 더할 때 검토자 줄이 소리 없이 빠질 수 있다. 소스 글에서 경로를 찾는 테스트는 변수로 만든 경로를 놓친다.

## 범위 밖

- ① `scripts/lib`를 기본 ⚠로: 승인된 `ask-core-warning` 기준을 바꾸므로 사람 결정. TASKS.md에 남김
- CODEOWNERS 머리말의 `PROTECTED` 낱말: `guard.mjs`의 문구와 `.github/CODEOWNERS`를 사람이 한 커밋에서 고침. TASKS.md에 남김
- 보호 범위와 ⚠ 목록 바꾸기. 하위 프로젝트의 `.claude/`·`.githooks/`는 guard가 막지만 CODEOWNERS(`/.claude/`)는 루트만 덮는 지금의 틈도 그대로(이 저장소에 그런 파일 없음)
- `sh`나 셸의 절대 경로로 실행한 스크립트를 기록하기(소스 글 방식이 맡음)

## 용어

없음

## 결정

위 표와 같다. 질문은 `questions.md`, 의견은 `scripts/pmx-auto decide`로 물었다. 기획 리뷰의 지적과 판단은 `cross-review.md`.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 입구마다 한 번, hook은 이벤트마다 흔한 입력 하나로 돌린다 (추정): 더 많은 갈래는 소스 글 방식이 맡음
- 실행 기록이 비거나 입구가 기록되지 않으면 실패 (추정): 기록기가 죽어도 통과하는 일을 막음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 없음
