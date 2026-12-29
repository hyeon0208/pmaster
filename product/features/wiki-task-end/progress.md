# wiki-task-end 진행 기록

T-135: 작업을 끝낼 때 고친 위키 페이지나 이유를 남기고 검사하기.

- 2026-12-30 task: T-135 (feature)
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 risky: 작업을 끝난 것으로 볼지 정하는 검사(verify)를 더함
- 2026-12-30 decision: 검사는 `scripts/verify` 안에 두고, 같은 코드를 `node scripts/lib/verify/wiki-record.mjs`로 따로도 돌림 — PR의 base checks가 main의 검사 코드로 보므로 PR이 느슨하게 고칠 수 없음 (by 자율 작업)
- 2026-12-30 decision: 작업 종류는 `task: T-135 (feature)` 모양으로 `feature`, `bug`, `refactor`, `other` 넷이고 앞의 둘만 검사함. 이어서 할 때 종류 없는 줄을 더해도 앞줄의 종류가 남음 — 문서 작업을 구조 정리라고 적으면 기록이 거짓이 됨 (by 자율 작업)
- 2026-12-30 decision: 새로 더한 줄의 괄호 안이 영어 낱말 하나인데 넷에 없으면 실패, 종류가 없거나 다른 글이면 알림 — 오타 하나로 검사가 꺼지지 않게 하면서 먼저 시작한 작업은 막지 않음 (by 자율 작업)
- 2026-12-30 decision: 적은 페이지는 정해진 자리에 있고 이 변경에서 바뀌었어야 함. 자동 목차와 README는 페이지가 아님 — 고치지 않은 페이지를 적으면 위키를 믿을 수 없음 (by 자율 작업)
- 2026-12-30 decision: 아직 위키로 옮기지 않은 주제 문서(`docs/topics/`)도 적을 수 있음. 승인된 네 자리에 하나를 더한 것이라 사람이 볼 것 — 연결한 프로젝트에서는 그 문서가 아직 그 주제의 페이지임 (by 자율 작업)
- 2026-12-30 decision: 이유는 비었거나 틀의 글 그대로일 때만 실패, 기능 폴더가 없는 작업은 알림만 — 뜻은 검토자가 보고, 잡일에 폴더를 강요하지 않음 (by 자율 작업)
- 2026-12-30 review: plan 2 reviewers, 14 findings (11 fixed)
- 2026-12-30 decision: 문서 검사를 켰는지는 기준 커밋과 지금을 함께 보고, 종류는 그 작업의 모든 `task:` 줄에서 찾음 — 같은 변경에서 표시를 지우거나 줄을 더해 검사를 끄지 못하게 함 (by 자율 작업)
- 2026-12-30 approved: intent and acceptance (5 items) by 자율 작업
- 2026-12-30 기준과 실패하는 테스트 23개 → 다섯 항목 모두 실패 → 검사(`wiki-record.mjs`), verify 연결, 지침, 문서 뒤 다섯 항목 모두 통과 (human interventions: 0, none)
- 2026-12-30 self-correct: nothing due
- 2026-12-30 wiki: docs/wiki/architecture/task-end-record.md, docs/wiki/architecture/status-and-resume.md, docs/wiki/features/built-features.md, docs/adr/0065-finished-tasks-record-their-wiki-pages.md
- 2026-12-30 검토 1차의 지적 5개를 모두 고침: 옛 `docs-index.mjs`를 두는 프로젝트, dev에서 main으로 가는 릴리즈, pmx-run의 끊긴 문장, 같은 변경에서 바꾼 종류, 다른 언어의 낱말 하나. 새 테스트 4개가 고치기 전에는 실패하고 뒤에는 통과
- 2026-12-30 decision: 검사는 `docs-index.mjs`에서 아무것도 가져오지 않음 — 옛 파일을 그대로 두는 프로젝트에서 verify 전체가 시작하지 못함. 표시가 같은지는 테스트가 봄 (by 자율 작업)
- 2026-12-30 decision: `git.mergeInto`가 `dev`면 `origin/dev`에서 이미 끝난 작업은 보지 않음 — dev에 들어올 때 보았고, 그 뒤 페이지를 옮기면 릴리즈가 막힘 (by 자율 작업)
- 2026-12-30 decision: 기준 커밋의 종류와 `feature:`도 세고, 새 줄의 모르는 낱말 하나는 영어가 아니어도 실패 — 같은 변경에서 검사를 끄거나 자기 언어로 적어 지나가지 않게 함 (by 자율 작업)
- 2026-12-30 남긴 것: `TASKS.md`의 작업 줄을 통째로 지우면 보지 않음. 드물고 검토에서 보임
- 2026-12-30 확인 못 함: 실제 밤샘 자율 작업의 리더와 실제 Claude Code 창에서 AI가 종류와 `wiki:` 줄을 스스로 쓰는지
- 2026-12-30 확인 못 함: `docs/pmaster/`의 영어와 중국어 문장을 원어민이 읽어 보는 것
- 2026-12-30 확인 못 함: 이미 연결한 실제 프로젝트가 업데이트한 뒤의 동작(임시 저장소로만 봄)
