# Tasks

## Document Role

이 문서는 승인된 `product/PRODUCT.md`와 `PLAN.md`를 실행 가능한 작업으로 쪼개 관리한다. 한 항목은 하나의 명확한 결과와 검증 방법을 가진다.

제품 정책을 새로 정의하지 않고 `product/PRODUCT.md`를 참조한다. 기술 선택을 새로 결정하지 않고 `PLAN.md`를 참조한다. 검증 전에는 완료 항목으로 옮기지 않는다.

## Item Format

```md
- [ ] T-001 [frontend] 닉네임 입력 검증 구현 -> depends: T-000 -> verify: 관련 Vitest 실행 -> feature: nickname -> commit: feat(fe): 닉네임 입력 검증
```

작업 번호는 이후 세션에서도 유지하며 의존 항목이 없으면 `depends`를 생략한다. 영향 범위가 있으면 `frontend`, `backend`, `design`, `infra`, `docs` 중 하나 이상을 표시한다. 각 항목에는 검증 방법과 제안 커밋 메시지를 기록한다. `verify`가 빈 항목은 `scripts/verify`가 실패시킨다. `product/features/<slug>/`가 있는 기능 작업은 `feature: <slug>`를 적는다. 진행 중인 항목은 한 번에 하나만 `In Progress`에 둔다. `In Progress`에 항목이 있으면 Claude Code Stop hook이 종료 전에 `scripts/verify`를 실행한다.

## Planned

- [ ] T-001 제품 정책과 사용자 흐름 확정 -> verify: `product/PRODUCT.md` 승인 -> commit: feat: 제품 정책 확정
- [ ] T-002 프론트엔드 프로필 제안 및 승인 -> depends: T-001 -> verify: `PLAN.md` 승인 -> commit: feat: 프론트엔드 프로필 승인
- [ ] T-003 [backend] JVM 버전과 Gradle toolchain 승인 -> depends: T-001 -> verify: `./gradlew test` -> commit: feat(be): JVM toolchain 설정
- [ ] T-004 [design] Pencil 화면과 Implementation Notes 작성 -> depends: T-001 -> verify: 관련 Pen 화면 검토 -> commit: feat: Pencil 화면 작성
- [ ] T-005 인프라 공급자와 배포 방식 승인 -> depends: T-001 -> verify: `PLAN.md` 승인 -> commit: feat: 인프라 배포 방식 승인
- [ ] T-000 [docs][backend] 템플릿 초기화·플랫폼 검토·Spring 프로필 지침 개편 -> verify: `cd backend && ./gradlew test --no-daemon` -> commit: feat: 템플릿 초기화 지침 개편
- [ ] T-011 [scripts] 자율 작업 세션에서 테스트가 PMX_AUTO_* 변수를 물려받아 실패: stop-hook·auto-guard 테스트가 띄우는 프로세스 환경에서 PMX_AUTO_RUN·PMX_AUTO_ROLE을 지운다(리더 세션의 scripts/verify가 이 둘 때문에 NOT VERIFIED, mistakes m-mxnspcvh3pa m-mxo6tskilj8) -> files: scripts/test/stop-hook.test.mjs, scripts/test/auto-guard.test.mjs -> verify: `scripts/verify` -> skill: pmx-run -> commit: fix: tests ignore the autonomous session's PMX_AUTO variables
- [ ] T-012 [decision] 사람 확인: 자율 작업(T-007)이 사람이 확인한 되돌리기 어려운 결정 2를 바꿈 — 같은 실패 연속 횟수를 실수 기록이 아니라 verify 증거에서 셈(`docs/adr/0004`), 그리고 대화 기록을 못 읽거나 형식을 알아볼 수 없을 때 문서 guard가 막지 않고 경고함(`docs/adr/0003`). 그 결과로 횟수가 기능(`--feature`)마다 따로 센다. 승인된 기준 문구 둘이 동작과 다름: evidence-pruned "10분 안에 바뀐 폴더는 지우지 않는다"(실제로는 결과가 없는 폴더만 10분 남김, 끝난 실행은 바로 개수에 듦), evidence-guarded 단계의 "drive 폴더 rm -rf 통과"(큰 삭제 규칙이 `rm -rf`를 막아 테스트는 `rm -r`). 그대로 둘지, 되돌릴지, 기준 문구를 고칠지 정한다 -> verify: 사람 확인 -> skill: pmx-run -> commit: chore: confirm records-cleanup decisions
- [ ] T-013 [scripts] records-cleanup 남은 작은 지적(1회차 검토): ① 문서 guard는 보호되지 않은 대화 기록(~/.claude/projects)의 줄을 믿어 `echo >>`로 Read를 꾸밀 수 있음(안내 장치라 막지 않음) ② 같은 실패 횟수를 각 result.json에 이어 적어 증거 보관 규칙과 떼기 ③ 큰 대화 기록을 hook마다 통째로 읽음(크기·mtime으로 캐시하거나 흘려 읽기) ④ 다른 설계(2회차 검토): 실행마다 작은 기록을 이미 보호된 `.pmaster/state/runs/<feature>/<run>.json`에 쓰고 횟수는 그것으로 세면, 증거 보호 규칙·이름 검사·보관 개수 연결을 모두 뺄 수 있음(T-012 결정에 따름) -> verify: `scripts/verify` -> skill: pmx-run -> commit: fix: records-cleanup follow-ups
- [ ] T-014 [scripts] verify의 기본 base가 로컬 main: origin/main보다 뒤인 로컬 main(squash 머지 뒤 받지 않은 상태)과 견주면 main에 이미 들어간 기준이 새 항목으로 보여 red "이미 통과"로 NOT VERIFIED(T-008에서 8건, `--base origin/main`이면 VERIFIED, 자율 작업 실행기는 이미 origin/main을 씀). 로컬 base가 origin/<base>의 조상이면 origin 쪽을 쓴다 -> files: scripts/lib/verify/git.mjs -> verify: `scripts/verify` -> skill: pmx-run -> commit: fix: verify compares with origin/<base> when the local base is behind
- [ ] T-015 [scripts] /pmx-status·세션 요약·이어 하기 안내의 사람에게 보이는 글이 한국어로만 나옴(`/pmx-auto` hook과 같음): `workflow.config.json`의 `docsLanguage`(en·zh)에 맞춰 낱말을 고른다 -> files: scripts/lib/status.mjs -> verify: `scripts/verify` -> skill: pmx-run -> commit: feat: /pmx-status text in the docs language
- [ ] T-016 [decision] 사람 확인: resume-and-list(T-008)를 실제 Claude Code 창에서 시험한다 — 단계마다(기획·디자인·테스트 먼저·구현·검토) 세션을 끊고 새 세션에서 "이어서 해줘"로 같은 단계부터 잇는지, 커밋 안 한 파일이 있는 채 다시 켠 뒤도 같은지(성공 기준 1·2), `/pmx-status`가 모델 없이 보이는지, 세션 시작 요약이 보이는지. 자율 작업이 사람 검토 없이 바꾼 것도 확인: pmx-run 1절의 `task: <id>` 줄, 5절의 판정 줄과 `scripts/pmx-status judge-key`, Resume 절, stage-line hook이 `/pmx-status`에서만 막는 것(`docs/adr/0005`, `0006`) -> verify: 사람 확인 -> skill: pmx-run -> commit: chore: confirm resume-and-list in a real session
- [ ] T-017 [scripts] resume-and-list 남은 작은 지적(1회차 검토): ① TASKS.md 파서가 셋(verify/tasks.mjs readTasks, session.mjs, status.mjs parseTasksText)이고 의존 순서도 session.mjs plan과 status.mjs ordered로 둘 — 하나의 모듈로 ② progress.md 승인·디자인 줄 정규식이 task-state.mjs와 status.mjs에 따로(task-state는 날짜 줄로 묶지 않음) — 한 곳에서 내보내기 ③ 실제 scripts/verify를 돌린 뒤 pmx-status 단계를 보는 통합 테스트(지금은 result.json·red.json을 손으로 만듦) ④ 다른 설계: 단계를 바꾸는 도구(verify, scripts/review, 판정, Stop hook, pmx-run 시작)가 작업 번호를 단 작은 구조 기록을 쓰고 단계는 그것만 읽기(T-013 ④와 같은 방향) ⑤ 진행 중 작업과 그 브랜치를 pmx-run 1절이 기록(`.pmaster/state/`)하고 land가 지우면, main에서 로컬 브랜치 이름·TASKS.md를 훑는 추측(최대 30번의 git 호출)을 뺄 수 있음 ⑥ 이어 하기 말 고르기를 hook에서 빼고 pmx-run Resume이 늘 `scripts/pmx-status resume`을 부르게 할지(2회차 검토) -> files: scripts/lib/status.mjs, scripts/lib/task-state.mjs, scripts/lib/verify/tasks.mjs, scripts/lib/session.mjs -> verify: `scripts/verify` -> skill: pmx-run -> commit: refactor: one TASKS.md and progress record model
- [ ] T-018 [decision] 사람 확인: protected-approve(T-009)를 실제 Claude Code 창에서 시험한다 — 보호 경로 패치를 `안전장치 변경` 질문으로 물어 [자세히 보기]가 hook이 읽은 원문을 보이고 같은 질문을 다시 하는지, [적용] 뒤 AI가 `git apply .pmaster/state/approved/<sha256>.patch`를 한 번 실행하고 두 번째는 막히는지, [거절]이면 적용하지 않는지. 자율 작업이 사람 검토 없이 정한 것도 확인: 이미 걸린 `auto/hook.mjs`에서 나눠 받음, 질문 형식(경로·sha256 앞 16자·파일마다 하는 일·약해지나·승인 방식), 복사본만 적용, Bash로 hook 스크립트 실행 금지(`docs/adr/0007`, `docs/project/adr/0002` 대체) -> verify: 사람 확인 -> skill: pmx-run -> commit: chore: confirm protected-approve in a real session
- [ ] T-019 [scripts] protected-approve 남은 작은 지적(의견자 추가안 중 미룬 것): ① [적용] 기록 때 대화 기록(transcript_path)의 AskUserQuestion tool_use_id와 답을 맞춰 보기(꾸민 hook 입력의 둘째 층) ② guard가 `~/.claude/projects` 쓰기를 막기(T-013 ①과 같은 곳) ③ 세션당 쓰지 않은 승인은 하나만(새 승인이 옛 것을 지움) ④ verify가 `git apply --reverse --check`로 승인된 패치가 실제로 들어갔는지 progress.md에 "applied" 표시 ⑤ settings.json에 AskUserQuestion PreToolUse hook을 두면(사람 승인) 질문을 보이기 전에 형식을 검사하고 그때 복사본을 떠 둘 수 있음 -> files: scripts/lib/approve.mjs, scripts/lib/guard.mjs -> verify: `scripts/verify` -> skill: pmx-run -> commit: fix: protected-approve follow-ups

## In Progress

작업을 시작한 항목을 `Planned`에서 이곳으로 옮긴다.

- [ ] T-009 [scripts] 안전장치 변경 버튼 승인: 보호 경로 패치를 쉬운 말 요약(하는 일, 약해지나)과 [적용][자세히 보기][거절]로 묻고, hook이 기록한 [적용]으로 그 패치만 한 번 AI가 적용 -> feature: protected-approve -> files: scripts/lib/guard.mjs, scripts/lib/approve.mjs, scripts/lib/auto/hook.mjs, .claude/skills/pmx-correct/ -> depends: T-008 -> verify: `scripts/verify` -> skill: pmx-run -> commit: feat: one-button approval for protected-path patches

## Completed

- [x] T-008 [scripts] /pmx-status와 이어 하기: 진행 중·다음·완료 작업과 진행 중 작업의 단계(기록으로 계산)를 AI 없이 스크립트로 보여 주고, 새 세션 시작 안내에 같은 요약, "이어서 해줘"로 그 단계부터 재개 -> feature: resume-and-list -> files: scripts/pmx-status, scripts/lib/status.mjs, scripts/lib/stage-line.mjs, scripts/lib/task-state.mjs, .claude/skills/pmx-status/, .claude/settings.json -> verify: `scripts/verify` -> skill: pmx-run -> commit: feat: /pmx-status and resume from the computed stage
- [x] T-007 [scripts] 기록 정리와 문서 가이드: 검사 증거 최근 5개+마지막 통과·30일, 해결된 실수 90일, 읽은 문서·반복 횟수 파일 없애기, 상태 파일 원자적 쓰기, docs/documents 가이드 3개 언어 -> feature: records-cleanup -> files: scripts/lib/verify/, scripts/lib/docs-guard.mjs, scripts/lib/mistakes.mjs, scripts/lib/stop-hook.mjs, docs/documents.md, docs/documents.ko.md, docs/documents.zh.md -> verify: `scripts/verify` -> skill: pmx-run -> commit: feat: prune evidence and old mistakes, drop two state files, documents guide
- [x] T-006 [scripts] 리뷰 하나로 묶기: pmx-review를 기획 승인 전·구현 뒤에 쓰고, 시작할 때 한 번의 입력으로 검토자 최소~최대(1~5) 지정·그 안에서 작업 크기로 고름(자율 작업도 같은 범위, 안전장치 5명·최소 3명 규칙 대신), 관점별 전문가 페르소나·인원이 적으면 관점을 나눠 모두 검토, 자율 작업의 의견자·마지막 확인도 페르소나, 키 없거나 실패하면 Claude 하위 에이전트로 대신, "백지에서 다시" 관점, 기획 단계 지적은 따져 묻기 질문 묶음으로 -> feature: review-unify -> files: .claude/skills/pmx-review/, .claude/skills/pmx-plan/, .claude/skills/pmx-grill/, .claude/skills/pmx-run/, scripts/review, scripts/lib/cross-review.mjs, scripts/lib/review/, scripts/lib/auto/, .claude/skills/pmx-auto/, docs/topics/autonomous-work.md, docs/adr/, scripts/lib/install/install.mjs, workflow.schema.json, docs/configuration.md, docs/how-it-works.md, docs/how-it-works.ko.md, docs/how-it-works.zh.md -> verify: `scripts/verify` -> skill: pmx-run -> commit: feat: one pmx-review for plans and code, reviewer range and personas, Claude fallback, fresh-start view
- [x] 공통 템플릿 초기화
- [x] T-010 [scripts] 자율 작업 중 보호 경로 쓰기(버그): 살아 있는 실행의 리더만 자기 작업 폴더의 보호 경로를 쓰고, 승인·기록·설정·.git·머지는 계속 막음, 보고서에 막힌 경로, depends 이유 -> feature: auto-guard -> files: scripts/lib/guard.mjs, scripts/lib/auto/, .claude/skills/pmx-auto/, docs/topics/autonomous-work.md, AGENTS.md -> verify: `scripts/verify` -> skill: pmx-run -> commit: fix: let the live run's leader write protected paths in its own worktree
