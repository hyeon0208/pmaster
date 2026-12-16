# adopt 후속: 연결한 앱의 AGENTS.md 표, 저장소에 올리는 .env, .env 접근 차단(adopt-followup) intent

- 상태: 승인 (2026-12-16, 지휘 세션이 사용자 대신 범위와 기본값을 정함)
- 날짜: 2026-12-16
- 변경 이력:
  - 2026-12-16 PR #40 검토(t12p, 지휘 세션) 반영: Grep 폴더 검색·glob, 심링크, MCP 다른 인자 이름, CLAUDECODE 지우기, 옛 [allowlist] 문법, extend 대상 보호, ./ 표기 거부. Bash 쓰기(echo >>, cp)와 git add -A는 막지 않고 문서를 사실대로 고침(cp .env.example .env 같은 정상 작업 때문).
  - 2026-12-16 초안. 계기: 한 연결 앱(Next.js, 루트 package.json)에서 adopt 뒤 사람이 손으로 고친 두 가지. AGENTS.md 표 7곳이 없는 `ci.yml`·`npm run check:docs`를 가리킴, 사용자가 저장소에 올리기로 정한 `.env.prod`를 pre-commit·gitleaks가 막음.

## 한 장 요약

| 항목 | 내용 |
|---|---|
| 무엇 | (1) adopt가 쓰는 AGENTS.md 블록이 그 프로젝트에 있는 CI 파일과 명령을 가리킨다 (2) 꺼진 문서 검사 줄은 블록에서 뺀다 (3) 설정 `committedEnvFiles`에 적은 .env 파일은 사람이 커밋할 때 pre-commit·gitleaks(staged·range·history)를 통과한다 (4) 에이전트는 `.env*`(`*.example` 제외)를 Read·Edit·Write 도구로 읽거나 쓰지 못한다 (5) `.gitleaks.toml`·`.gitleaksignore`는 보호 경로다 |
| 누가 | pmaster를 기존 앱에 연결해 쓰는 사람, 운영 비밀값 파일을 private 저장소에 두는 사람 |
| 그대로 | 다른 `.env` 커밋 차단, 에이전트의 `git add .env*` 차단, pmaster 저장소와 새 프로젝트의 AGENTS.md, 프로젝트 자신의 `.gitleaks.toml` 규칙 |
| 성공 기준 | 각 항목의 재현 테스트가 지금 실패하고 구현 뒤 통과한다. 정상 작업(`.env.example` 읽기·쓰기, `src/env.ts`, `.envrc`, `cp .env.example .env`)은 막히지 않는다 |

| 결정 | 고른 것 | 누가 |
|---|---|---|
| 설정 이름과 자리 | 맨 위 `committedEnvFiles`(배열). `git` 블록은 `pmx-init --mode`가 다시 쓰므로 넣지 않는다 | 에이전트(근거: 모드 바꿀 때 사라지지 않게) |
| 사람·에이전트 구분 | pre-commit이 `CLAUDECODE`가 있으면 에이전트로 본다. 실수 막기일 뿐 경계가 아니다(지우면 통과). 경계는 사람 검토(CODEOWNERS) | 에이전트 |
| guard와 committedEnvFiles | guard는 설정을 읽지 않는다. 에이전트의 .env 접근·`git add`는 목록과 상관없이 막는다 | 지휘 세션(에이전트 쓰기 계속 막기) |
| .env 읽기 차단 범위 | Read·Edit·Write·MultiEdit·NotebookEdit·Grep의 path, MCP 도구의 경로 필드. Bash(`cat`, `git diff`, 폴더 전체 grep)는 막지 않는다(정상 명령이 너무 많이 막힘) | 지휘 세션 기본값, 범위는 에이전트 |
| `.gitleaksignore`도 보호 | 보호한다. `.gitleaks.toml`과 같은 구멍(지문 하나로 검사를 끔) | 에이전트 |
| 새 로직 자리 | `scripts/lib/env-files.mjs`. guard.mjs는 호출 줄만(다른 세션이 guard.mjs를 고치는 중) | 지휘 세션 |

## 하지 않는 것

- 이미 연결한 프로젝트를 고치는 일(pmx-update, T-018 몫). 그 프로젝트의 손 수정은 그대로 둔다.
- Bash로 .env를 읽는 것을 막는 일.
