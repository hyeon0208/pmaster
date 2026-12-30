# 규칙 대조표

옛 글(2026-12-30, 커밋 548d050c)의 규칙이 새 글의 어디에 있고, 뺀 설명이 어디에 적혀 있는지. "옛 줄"의 규칙은 모두 새 표에 있고, "합침"은 한 줄이 됐다. 한 번 견준 기록이다. 테스트가 읽지 않고, 두 글을 나중에 고쳐도 이 표는 고치지 않는다.

## `AGENTS.md`의 규칙 표

"뺀 것"이 "없음"이면 규칙과 막는 것이 그대로이고 파일 이름만 줄었다. 두 줄이 "합침"이면 새 표에서 한 줄이다.

| 옛 줄 | 뺀 것 | 적혀 있는 곳 |
|---|---|---|
| 비밀 값 커밋 금지 | main의 규칙으로 본다는 말 | `docs/wiki/architecture/autonomous-handover.md` |
| `.env`를 읽고 쓰지 않음 | 링크를 따라가 판정함, glob이 무시된 파일에도 닿는 까닭 | `scripts/lib/env-files.mjs`, `scripts/lib/guard.mjs`의 주석 |
| 문서를 먼저 읽음 | 기록을 읽지 못하면 경고하고 통과함 | `docs/adr/0003`, `scripts/lib/docs-guard.mjs`의 주석 |
| 위키 목차 | 목차에 정책, 용어집, 화면, 기획이 있는지도 적힘. merge-base와 견줌 | `scripts/lib/docs-index.mjs`, `scripts/check-docs.mjs` |
| `SKILLS.md`의 스킬 | 없음 | |
| `documents.md`의 경로 | 연결한 프로젝트에서는 pmaster 스크립트만 봄(문장에 남김) | |
| 디자인 캔버스 | `id="design-canvas"` | `docs/wiki/architecture/design-canvas.md` |
| 디자인 승인 전 화면 코드 | 막는 도구의 이름(Edit, Write, `>`, `tee`) | `scripts/lib/plan-gate.mjs`의 주석 |
| CODEOWNERS | ⚠가 붙는 파일의 예 | `docs/wiki/architecture/protected-approval.md` |
| git hook이 켜짐 | 없음 | |
| 번역 문서의 구조 + 참고 코드에 번역 없음 (합침) | 다른 프로젝트의 번역본은 막지 않고 견주기만 함 | `scripts/check-docs.mjs` |
| `scripts/verify`가 완료를 정함 | 기준 브랜치가 없으면 INCONCLUSIVE | `docs/pmaster/how-it-works.md` |
| `acceptance.json`은 기준만 | 없음 | |
| 기준과 실패하는 테스트를 먼저 커밋 | 없음 | |
| 테스트를 줄이지 않음 + 확인을 지우지 않음 (합침) | 없음 | |
| 틀의 버전 | 검사 이름 | `scripts/lib/verify/checks.mjs` |
| `apps` | 목록에서 뺐는데 폴더가 남은 앱도 알리기만 함 | `docs/wiki/architecture/app-list.md` |
| `TASKS.md`의 verify 칸 + 번호 하나는 작업 하나 (합침) | 기준에 이미 있던 중복은 알리기만 함, 최신 기준과 합친 글도 봄 | `docs/adr/0044`, `docs/pmaster/how-it-works.md` |
| 위키 기록 줄 | 종류 없는 줄과 문서 검사가 없는 프로젝트 | `docs/wiki/architecture/task-end-record.md`, `docs/pmaster/how-it-works.md` |
| VERIFIED 전에 멈추지 않음 | 같은 내용의 VERIFIED를 다시 돌리지 않음, 오래 걸리는 verify를 끊음 | `docs/wiki/architecture/stop-hook.md`, `docs/pmaster/how-it-works.md` |
| 승인된 항목의 `verify` + 자율 작업의 `acceptance.json` (합침) | 실행기의 기준 검사로 판정함, Bash로 쓴 것은 실행기가 봄 | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 자율 작업은 자기 폴더에만 씀 | 보지 못하는 명령, 커밋을 따로 만든 저장소에서 판정함 | `docs/wiki/architecture/autonomous-sessions.md`, `docs/wiki/architecture/autonomous-judging.md` |
| 같은 실패 | 앞 실행의 결과로 셈 | `docs/adr/0004` |
| 판정을 다시 받음 | 없음 | |
| 고친 것을 다시 읽음 | 없음 | |
| PR 틀 | 없음 | |
| main에 합치기 | 없음 | |
| 되풀이한 실수 | `.pmaster/mistakes.jsonl` | `docs/pmaster/how-it-works.md` |
| 새 검사의 증명 | `proof.md`, `proof.json` | `.claude/skills/pmx-correct/SKILL.md`, `scripts/lib/prove-check.mjs` |
| 보호 파일 | `pmx-init --adopt`, `PMASTER_SCRIPTS`, 새 기준은 AI가 써도 된다는 말 | `scripts/lib/protected-paths.mjs`, `product/AGENTS.md` |
| 자율 작업의 시작 | 문장을 찾는 법(12시간, 한 번) | `docs/wiki/policy/autonomous-merge.md` |
| AI에게 어디까지 맡길지 + GitHub에 올리기 (합침) | 올리기 전에 비밀 값을 찾음 | `docs/wiki/architecture/github-setup.md` |
| Codex에서 같은 검사 | 호출의 종류, 사람이 믿은 hook만 돈다는 까닭 | `docs/wiki/architecture/codex-sessions.md`, `AGENTS.md`의 "Codex" 절 |
| 리뷰를 Claude로 보냄 + Codex로 보냄 (합침) | 답을 적는 hook의 구현 | `docs/wiki/architecture/subscribed-codex.md` |
| pmaster 업데이트 | 열쇠 파일의 이름 | `docs/wiki/architecture/pmx-update-safety.md` |
| 커밋, push, PR | main 강제 push 금지(다음 줄에 있음) | |
| main에 바로 push 금지 등 | verify가 그 ref와 견준다는 까닭, hook이 AI에게만 막는다는 말 | `docs/wiki/architecture/autonomous-resume.md`, `scripts/lib/guard.mjs`의 주석 |

## `AGENTS.md`의 다른 절

위키 페이지의 `description`이 프로젝트 문서라는 말(같은 문장의 "Wiki pages"에 들어 있음), 커밋 규칙과 틀 규칙의 되풀이만 뺐다.

## `pmx-run`

| 절 | 뺀 것 | 적혀 있는 곳 |
|---|---|---|
| 머리말, 2 | 스킬을 읽는 법이 두 번 | 한 번만 남김 |
| 0 | `git.mode`의 값, CI가 돌리는 것, "small change"의 뜻(쓰는 곳이 없음) | `docs/pmaster/configuration.md`, `docs/pmaster/how-it-works.md` |
| 1 | 상태를 읽는 명령의 이름, 결정 기록은 강제하지 않는다는 말 | `docs/wiki/architecture/status-and-resume.md`, `docs/adr/README.md` |
| Split work | 겹침을 세는 법, 창의 종류와 설정, 설치 실패 안내, `origin/` 사본 | `docs/pmaster/configuration.md`(`sessions`), `docs/pmaster/how-it-works.md`(`origin/` 사본), `scripts/lib/task-records.mjs`의 주석(겹침), `scripts/lib/session.mjs`가 찍는 말 |
| Resume | 기록을 읽는 파일, 막는 검사의 이름 | `docs/wiki/architecture/status-and-resume.md` |
| 3 | Stop hook이 CI에서 돌지 않음, `timed out`이 끊은 명령이라는 구현 | `docs/pmaster/how-it-works.md` |
| 4 | 문서 검사가 무엇에 실패하는지 | 검사가 찍는 말, `docs/wiki/README.md` |
| 5 | key를 만드는 법 | `docs/adr/0006`, `docs/wiki/architecture/status-and-resume.md` |
| 6, 7 | `scripts/land`가 찍는 명령의 글자, 거절할 때의 말 | `scripts/land`가 찍는 말 |
| 8 | 되풀이 | |
