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
- 2026-12-17 red: 051e05c `test: pmx-update acceptance criteria` — 10개 기준 모두 구현 없이 실패(기록 파일 없음, scripts/pmx-update 없음, guard가 묻지 않음, 알림 없음)
- 2026-12-17 구현: `scripts/pmx-update`·`scripts/lib/update/run.mjs`(원본 clone, 태그, 자율 작업 거절)·`scripts/lib/update/notice.mjs`(태그·세션 알림)·`scripts/lib/install/update.mjs`(계획·미리보기·반영·verify), install.mjs `OWNED`·`recordText`·`withRecord`, adopt.mjs를 `adoptFiles`·`adoptBlocks`로 나누고 기록을 stage, guard `updateCall`과 protected-ask `updateApply`(허락 창), protected-paths(`pmx-update`, `scripts/lib/update|install` ⚠), skills-hook 알림, `/pmx-update` 스킬·SKILLS.md·.gitignore·REQUIRED_SKILLS
- 2026-12-17 decision: pmx-init 기록은 planFiles가 아니라 cli의 `withRecord`에서 더함 — planFiles 결과에 `.pmaster/`가 없어야 한다는 기존 테스트(criterion 3)를 그대로 두는 더 작은 변경 (by 자율 작업)
- 2026-12-17 decision: 프로젝트가 고친 파일을 [new]로 바꿀 때 약화로 세는 것은 검사 장치(⚠) 파일만 — scripts/ 아무 파일이나 [new]마다 --accept-weaker를 요구하면 확인이 무뎌짐 (by 자율 작업)
- 2026-12-17 decision: 기록 없는 프로젝트에서 프로젝트에 없는 파일은 지운 것이 아니라 추가로 봄 — 기준이 짐작이라 "프로젝트가 지웠다"고 단정할 수 없음(예: pmx-update가 생기기 전 연결) (by 자율 작업)
- 2026-12-17 decision: guard의 pmx-update 판정은 guard의 셸 parse로 명령 조각의 첫 실행 낱말을 봄(heredoc 본문·따옴표 글은 자료) — 처음 정규식은 문서를 쓰는 heredoc까지 막았음 (by 자율 작업)
- 2026-12-17 decision: `.claude/settings.json`은 이 실행에서 바꿀 수 없어(작업 줄의 files에는 있음) 새 hook 대신 기존 SessionStart hook(skills-hook.mjs)에 알림을 넣음 (by 자율 작업)
- 2026-12-17 docs: docs/topics/pmx-update.md(새, PMASTER_ONLY), docs/adr/0009·0010(자율 작업 결정), protected-approval.md(updateApply, ⚠ 목록), docs/documents 3개 언어(installed.json·update-check.json), README 3개 언어, CHANGELOG, TASKS.md T-034(사람 확인)·T-035(뒤로 미룬 것)
- 2026-12-17 확인 못 함: 실제 Claude Code 허락 창이 pmx-update 반영에서 뜨는지와 허용 규칙이 건너뛰는지(T-034), 공식 저장소 https clone·`git ls-remote` 알림(테스트는 로컬 원본과 확인 캐시만 씀)
- 2026-12-17 verify: VERIFIED (base origin/main, 4 checks, 99 acceptance items, 10 red, tests 613 -> 623, 증거 .pmaster/evidence/pmx-update/20261217-011203-339-753f)
- 2026-12-17 review: pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-17 실제 확인: 이 브랜치를 임시 저장소에 v1.1.0으로 태그하고, 진짜 v1.0.0의 pmx-init(init)과 --adopt로 만든 프로젝트를 `--base v1.0.0`으로 업데이트(verify 스텁 없음). 처음엔 ① 예전 답변 키로 거절 ② 새 verify가 docs/INDEX.md 없음으로 NOT VERIFIED ③ adopt는 옛 트리를 계획 못 해 거절 ④ 기록 없는 adopt에서 AGENTS.md가 파일·블록 둘로 겹침 — 고친 뒤 둘 다 VERIFIED
- 2026-12-17 decision: 예전 답변 파일(branchStrategy·mainAutoCommit·autoPush)은 프로젝트 git 블록, 없으면 같은 동작의 git 모드로 읽고 파일은 그대로 — 답변 파일은 프로젝트 것 (by 자율 작업)
- 2026-12-17 decision: docs/INDEX.md가 없고 docs guard 안내가 있으면 프로젝트의 topics·adr로 만들어 더함(있으면 손대지 않음) — 새 verify의 check:docs가 요구하고, 생성 파일이라 덮어쓸 일이 없음 (by 자율 작업)
- 2026-12-17 decision: 옛 트리를 새 코드로 계획할 수 없으면 옛 파일을 바이트 그대로 기준으로 쓰고(이 프로젝트가 관리하는 경로만) 블록은 기준 없음으로 고를 것 — 거절보다 사람이 고르는 편이 첫 업데이트를 가능하게 함(성공 기준 6) (by 자율 작업)
- 2026-12-17 decision: 기록의 원본이 공식 저장소가 아니면 `--source`를 직접 줘야 받고, 세션 알림은 공식 저장소에만 물음. 로컬 `--source`는 기록에 적지 않음 — 앞서 적은 "https만이면 다른 코드를 못 돌림"은 다른 https 저장소를 막지 못해 틀렸음(검토 지적) (by 자율 작업)
- 2026-12-17 decision: 고를 파일은 `--diff <경로>`로 두 쪽을 보여 줌, Apply 줄은 받은 `--project`·`--source`를 그대로 되풀이, verify가 INCONCLUSIVE면 따로 알림, 블록 바꾸기는 함수 치환(`$&` 그대로) (by 자율 작업)
- 2026-12-17 self-correct: 이 작업의 verify 실패 기록 없음(첫 verify가 VERIFIED). `scripts/mistakes due`의 묶음은 이전 작업 것(T-029가 처리)이라 그대로 둠
- 2026-12-17 verify: 고친 뒤 `scripts/verify` → VERIFIED (4 checks, 99 items, 10 red, tests 613 -> 624, 증거 .pmaster/evidence/_run/20261217-012947-370-dd80); 실제 v1.0.0 init·adopt 업데이트를 테스트로 고정(v1.0.0 태그가 없는 얕은 checkout에서는 건너뜀)
- 2026-12-17 verify: 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 99 items, 10 red, tests 613 -> 624, 증거 .pmaster/evidence/_run/20261217-013516-133-d7f5), `scripts/audit-run` PASS (보호 경로 바뀜: guard·protected-ask·protected-paths·skills-hook·install/·update/·scripts/pmx-update·pmx-update 스킬 — 사람 검토 필요)
