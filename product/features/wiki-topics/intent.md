# 남은 주제 문서를 위키로(wiki-topics) intent

- 상태: 자율 작업이 정함 (2026-12-26, 사람 검토 없음)
- 계기: TASKS.md T-142. 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 업데이트, 보호 파일 허락 창, 작업 목록, 지금까지 만든 기능, Claude Code 시험 결과를 위키 목차 하나에서 찾는다. 지금은 `docs/topics/`와 `docs/project/`에 흩어져 있고 두 파일은 영어다.
- 성공 기준: `acceptance.json` 4개. 원본의 결정·규칙·남은 문제가 하나도 빠지지 않았음을 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표:

  | 항목 | 결정 | 근거 |
  |---|---|---|
  | 페이지 | 원본 5개를 7쪽으로 | `pmx-update.md`만 길고 주제가 셋이라 나눔 |
  | 읽기 연결 | 원본의 `paths`를 모두 옮기되, 나눈 쪽은 자기가 설명하는 파일만 | T-137과 같은 규칙 |
  | 글 | 한국어 원본은 문장을 거의 그대로, 영어 원본은 뜻을 그대로 한국어로 | 빠지거나 뜻이 바뀌지 않게. 위키는 문서 언어로 씀 |
  | `docs/topics/README.md` | 그대로 둠 | 연결한 프로젝트와 업데이트가 씀. 빼는 일은 T-141 |
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 원본 | `paths` |
|---|---|---|
| `architecture/pmx-update.md` | `pmx-update.md`의 흐름, 파일 종류, 기준 내용, 기록, `.gitignore` 블록과 `docs/raw/`, 목차와 위키 폴더, 예전 답변 파일, 반영 위치, 의존성 설치, 기록 없는 프로젝트, 세션 시작 알림, 이 주제의 한계 | `scripts/pmx-update`, `scripts/lib/update/**`, `install/update.mjs`, `install/install.mjs`, `install/adopt.mjs` |
| `architecture/pmx-update-safety.md` | `pmx-update.md`의 서명 확인, 약해지는 변경, 알림, 누가 반영하나, 준비 worktree, 원본의 자리, 이 주제의 한계 | 원본 그대로(여섯 개 모두) |
| `operations/release-signing.md` | `pmx-update.md`의 서명 열쇠 | `update/allowed_signers`, `update/signature.mjs` |
| `architecture/protected-approval.md` | `protected-approval.md` | 원본 그대로 |
| `architecture/status-and-resume.md` | `status-and-resume.md` | 원본 그대로 |
| `features/built-features.md` | `docs/project/features.md` | 없음 |
| `architecture/claude-code-behavior.md` | `docs/project/experiments.md` | 없음 |

- `pmx-update.md`를 나눈 덕에 덜 읽는 것은 `scripts/lib/guard.mjs`뿐이다. 새 버전을 놓는 코드(`install.mjs`, `adopt.mjs`)는 보호 파일과 `CODEOWNERS`도 다루므로 지금처럼 안전장치 쪽까지 읽는다.
- 기능 목록과 시험 결과의 `description`에는 "만들 때의 기록", 시험한 버전과 날짜, 그 뒤로 다시 시험하지 않았다는 것을 적는다. `/pmx-ask`가 옛 모습을 지금 동작으로 답하지 않게 하기 위해서다.
- 영어와 중국어 README의 링크에는 한국어 문서라고 적는다.
- 원본의 줄마다 옮긴 곳이나 옮기지 않은 이유를 `moved.md`의 표에 적는다. 원본은 커밋 7a929c8의 것이다. 테스트가 읽으므로 T-143에서도 남긴다.
- 원본을 가리키던 곳을 새 페이지로 고친다: README 세 언어, `docs/project/README.md`, `docs/project/adr/`와 `docs/adr/0006`·`0008`·`0012`(경로만), `scripts/lib/install/update.mjs`와 `scripts/lib/update/allowed_signers`의 주석, `scripts/test/protected-table.test.mjs`.
- `scripts/lib/install/install.mjs`의 `PMASTER_ONLY`에서 `docs/topics/`의 네 줄을 뺀다. 위키 페이지는 이미 새 프로젝트에 들어가지 않는다.

## 왜
- "왜 이렇게 되어 있나"의 답이 영어 표, 주제 문서, 결정 기록에 나뉘어 있어 어디를 볼지 알아야 찾는다.
- `scripts/lib/guard.mjs`를 고칠 때 업데이트의 파일 종류와 기록까지 읽어야 한다.

## 범위 밖
- `docs/project/adr/`: 코드와 README가 번호로 가리켜 남긴다(`service-wiki`에서 승인).
- `docs/topics/README.md`와 주제 문서를 읽고 검사하는 장치(T-141)
- pmaster 사용법 페이지(`docs/pmaster/`, T-141), 끝난 기능의 기획서(T-143)
- 끝난 작업의 줄과 기획서·진행 기록에 적힌 옛 경로: 그때의 기록이라 그대로 둔다.
- 원본에 적힌 동작이 코드와 맞는지 다시 확인하기, Claude Code 시험을 새 버전에서 다시 하기

## 용어
없음

## 결정
- 옮기며 고치는 것은 자리를 가리키는 말("위", "아래"), 나눈 문단의 처음과 끝, 서로의 링크, 번역뿐이다. 그 밖에 고친 것은 `moved.md`에 적는다.
- 고치지 않은 안전장치의 틈은 무엇을 막지 못하는지만 옮기고, 넘어가는 방법은 뺀다(위키 규칙). `moved.md`에는 줄 번호와 뺐다는 말만 적고 방법은 옮겨 적지 않는다.
- 기능 목록은 만들 때의 모습이라고 머리에 밝히고, 뒤의 기능이 바꾼 줄에는 무엇이 바꿨는지 짧게 붙인다. 붙인 줄은 `moved.md`에 적는다.
- 이 작업이 머지되기 전에 main이 원본을 고치면(지금 T-086이 `status-and-resume.md`를 고치는 중) 그 내용을 새 페이지에 옮기고, `progress.md`의 대조 기록에 그 커밋을 더한다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 기능 목록은 만들 때의 기록으로 두고 앞으로 더하지 않음 (추정): 새 기능은 자기 쪽과 `CHANGELOG.md`에 적힘. 지금도 빠진 기능이 많음
- 영어 원본은 남기지 않음 (추정): 같은 내용을 두 곳에 두면 어긋나고, 중복 문서를 지우기로 한 승인과도 맞음. 영어로 쓴 `docs/project/adr/`는 남음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
