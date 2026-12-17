# pmx-update 진행 기록

T-018: 연결된 프로젝트가 pmaster 새 릴리스(태그)를 가져온다.

- 2026-12-17 task: T-018
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람의 말 "검토 1")
- 2026-12-17 decision: 반영 코드는 새 버전 쪽에서 돈다 — 프로젝트의 `scripts/pmx-update`(얇은 시작기, `scripts/lib/update/run.mjs`)가 pmaster 원본을 임시 폴더에 받아 대상 태그의 `scripts/lib/install/update.mjs`를 실행. 나중에 바뀐 설정 이름·파일 배치를 새 버전만 알기 때문; 검토자 셋 모두 A (by 자율 작업)
- 2026-12-17 decision: [적용]은 미리보기가 준 지문을 단 `--yes <지문>`이고, AI의 Bash 호출은 guard가 Claude Code 허락 창(ask)으로 보냄(ADR 0007과 같은 장치). 사람이 답할 수 없는 모드·이은 명령·자율 작업 세션은 막음, 원본 클론의 `install/update.mjs --yes` 직접 호출도 같게 — 검토자(tech·risk) 지적 (by 자율 작업)
- 2026-12-17 decision: 약해지는 변경 = 보호 파일 삭제, `.claude/settings.json` hook 명령 빠짐, CODEOWNERS 줄 빠짐, 프로젝트가 고친 보호 파일을 새 버전으로 바꾸기. `--accept-weaker`가 더 필요. 검사 장치(⚠) 파일이 바뀌는 수와 공식 저장소가 아닌 원본은 맨 위에 알림만 — 바이트로 약해짐을 알 수 없음. 릴리스가 약화를 스스로 적는 방식·CI 단계 비교·서명 태그는 뒤로(TASKS.md) (by 자율 작업)
- 2026-12-17 decision: 프로젝트가 고친 파일의 기본은 그대로 두기, `--choose <경로>=new|keep|merge`; merge는 기준 버전 내용(지문이 기록과 같을 때만)으로 `git merge-file`, 충돌이면 그대로 두고 알림 (by 자율 작업)
- 2026-12-17 decision: 기록은 `.pmaster/installed.json`, `.pmaster/`는 무시 목록에 그대로 두고 `git add -f`로 올림 — 어느 프로젝트의 .gitignore도 바꾸지 않음 (by 자율 작업)
- 2026-12-17 decision: 세션 시작 알림은 기존 SessionStart hook(`skills-hook.mjs`)에서, 하루 한 번 `git ls-remote --tags`(3초, https만, 묻기 없음), 결과는 `.pmaster/state/update-check.json`. `.claude/settings.json`은 이 실행에서 바꿀 수 없어 새 hook을 더하지 않음 (by 자율 작업)
- 2026-12-17 decision: 기록 없는 프로젝트는 v1.0.0 이상 태그마다 그대로 복사되는 파일(scripts/·.githooks/·.claude/skills/)이 같은 수를 세어 가장 많은 태그(같으면 새 것)를 보여 주고, 절반 미만이면 '모름'. 어느 쪽이든 `--base <태그>`를 줘야 반영 (by 자율 작업)
- 2026-12-17 decision: 반영은 새 브랜치 `chore/pmx-update-<버전>`, 쓴 파일만 stage, 새 버전의 `scripts/verify`; VERIFIED이고 `git.autoCommit`이 true일 때만 커밋, push·PR은 명령만 보여 줌 (by 자율 작업)
- 2026-12-17 decision: pmaster 파일 범위 — scripts/, .githooks/, 프로젝트의 pmaster 스킬, judge, settings.json, workflow.schema.json, SKILLS.md, CI 파일, CODEOWNERS, docs/configuration·how-it-works·documents, docs/topics·adr의 README, product/README·AGENTS·CLAUDE, frontend/design 규칙, .editorconfig, THIRD_PARTY_NOTICES, init 프로젝트의 루트 package.json·lock·AGENTS.md·CLAUDE.md. adopt 프로젝트는 AGENTS.md·CLAUDE.md·.gitignore·THIRD_PARTY_NOTICES의 블록만. init 프로젝트의 .gitignore는 다루지 않음(통째로 바꾸면 프로젝트 줄이 빠져 .env가 드러날 수 있음 — risk 검토자). docs/reference-code는 다루지 않음(AGENTS.md: 기존 프로젝트의 레퍼런스는 자동으로 덮어쓰지 않음). package-lock.json은 package.json을 그대로 두면 함께 그대로 (by 자율 작업)
- 2026-12-17 decision: 기록의 source는 https만 받고, 로컬 원본은 명령줄 `--source`로만 — 커밋된 기록을 바꿔 다른 코드를 돌리게 하지 못하게(risk 검토자) (by 자율 작업)
- 2026-12-17 decision: 스크립트 출력은 영어(pmx-init·adopt와 같음), 사람에게 바로 보이는 세션 알림만 docsLanguage. `/pmx-update` 스킬이 docsLanguage로 풀어 말함 (by 자율 작업)
- 2026-12-17 approved: intent and acceptance (10 items) by 자율 작업
