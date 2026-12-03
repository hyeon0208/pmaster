# Project Instructions

## Sources of Truth

작업 우선순위는 이 문서, 가장 가까운 패키지 `AGENTS.md`, `product/PRODUCT.md`, `PLAN.md`, `TASKS.md`, 해당 구현 레퍼런스, 기존 코드 순서다. 규칙이 충돌하면 구현하지 말고 차이를 명시한다.

`product/PRODUCT.md`는 제품 정책의 기준이다. `PLAN.md`는 서비스별 기술·플랫폼·배포 결정을 기록한다. 제품 정책을 코드, 지침, 작업 목록에 중복하지 않는다.

## Project Initialization

새 서비스를 초기화할 때는 파일을 만들기 전에 누락된 결정 전체를 목록화하고 PLAN 모드에서 확인한다. 최소 확인 항목은 서비스 식별자·JVM, 제품/기획/정책 문서의 위치 또는 내용, 프론트엔드, 디자인, 인프라·배포, 인증·외부 연동, 배포 플랫폼, Spring Boot 환경 프로필이다.

사용자 답변으로 `product/PRODUCT.md`, `PLAN.md`, `TASKS.md` 초안을 작성한 뒤, 배포 플랫폼에 맞춰 정책과 기획을 최종 검토한다. 웹은 반응형·브라우저 권한·접근성, 앱은 스토어 정책·딥링크·권한·네트워크 상태, 앱인토스는 SDK·심사·화면·인증 제약을 확인한다. 부족하거나 부적합한 점은 정책·기획·작업 목록의 수정안으로 제안하고 승인 후에만 구조를 생성한다.

확정된 정책은 `TASKS.md`에서 기능 단위로 `design` → `backend` → `frontend` 순서로 나눈다. 각 항목에는 범위, 선행 조건, 검증 방법을 적고 안정적인 작업 번호를 유지한다. 화면이 없는 내부 기능도 디자인 영향이 없음을 명시한 뒤 백엔드 작업으로 진행한다. 구현은 반드시 이 순서를 따르며, 프론트엔드는 완성된 디자인과 백엔드 API 계약을 기준으로 화면과 API 연동을 동기화한다.

## Change Rules

* 요청 범위만 변경하고, 기존 staged 또는 untracked 변경을 되돌리지 않는다.
* 새 라이브러리, 클라우드 서비스, 인증 체계는 필요성과 현재 버전을 확인한 뒤 사용자 승인을 받아 도입한다.
* 프레임워크·SDK·클라우드 API처럼 버전 의존적인 구현은 Context7 또는 공식 문서로 확인한다.
* JVM 버전은 `PLAN.md`에서 승인한다. Gradle toolchain, Docker 이미지, GitHub Actions Java 버전은 항상 같은 JVM 버전으로 맞춘다.
* 작업 시작과 완료 시 `TASKS.md`를 갱신한다.
* 사람이 교정하면 코드를 바로 고치고 `scripts/mistakes add --source user --rule "<말 그대로>" --scope task|rule|candidate|style`로 기록한다. `rule`이면 `pmx-correct`로 검사 패치와 증명을 준비하고, 반영은 기능 커밋 뒤 별도 커밋으로 한다(pmx-run 밖 세션도 같다).
* 코드 식별자와 API 필드는 영어로 작성한다.
* 작업과 검증은 하나의 기능 단위로 끝낸다. 작업 목록에는 항목별 커밋 메시지를 함께 제안한다. 커밋이 허용된 경우에만 완료한 작업 묶음을 커밋하며, 프론트엔드 기능은 `feat(fe): <기능>`, 백엔드 기능은 `feat(be): <기능>`, 디자인·공통 프로젝트 변경은 `feat: <변경>` 형식을 사용한다. 사용자가 특정 작업 번호까지 연속 구현과 커밋을 허용하면 `TASKS.md` 순서대로 각 묶음을 검증·커밋한 뒤 다음 항목으로 진행한다.

## Design Synchronization

UI 구현 전 `design/<service-slug>.pen`의 관련 화면과 `Implementation Notes`를 확인한다. 화면 정책이나 사용자 흐름이 바뀌면 Pen 영향과 `product/PRODUCT.md` 영향을 함께 확인한다. 화면에 영향을 주지 않는 내부 변경은 Pen을 수정하지 않는다.

화면 프레임에는 사용자에게 보이는 시각 요소만 둔다. UX 정책, 상태, 애니메이션, 구현 제약은 Pen의 `Implementation Notes` 페이지에만 둔다.

## Reference Code

구현 전 이 프로젝트 스택의 `docs/reference-code/<영역>/<스택>/**/[CONTEXT]_guidelines.md`(예: `backend/spring-boot`, `frontend/react-vite`)를 읽고 같은 패턴을 사용한다. 다른 스택 폴더는 읽지 않는다. `[IGNORE]_deprecated.md`의 코드는 새 코드에 사용하지 않는다. 레퍼런스가 컨벤션과 코드 스타일의 원본이다. 컨벤션이나 스타일을 바꿀 때는 항상 레퍼런스를 함께 고친다. 프로젝트에서 더 나은 패턴이 나오면 pmaster 반영 제안을 남기고, 반영은 pmaster 원본에서 한다. 기존 프로젝트의 레퍼런스는 자동으로 덮어쓰지 않는다.

## Enforced Rules

| 규칙 | 강제 수단 | 위치 |
|---|---|---|
| 비밀값을 커밋하지 않는다 | gitleaks: 커밋 전·push 전 git hook과 CI | `scripts/check-secrets`, `.githooks/`, `.github/workflows/ci.yml` |
| git hook을 켠다 | `scripts/doctor`가 `core.hooksPath` 확인 | `scripts/doctor` |
| 번역 문서는 영어판과 제목 구조·갱신일을 맞춘다 | `npm run check:docs` | `scripts/check-docs.mjs` |
| 완료 판정은 `scripts/verify`가 한다(VERIFIED만 완료) | `scripts/verify`, CI job `verify` | `scripts/lib/verify/`, `.github/workflows/ci.yml` |
| `acceptance.json`에는 기준만 둔다(`passes` 같은 결과 필드 금지, 항목 3~10개) | `scripts/verify` 스키마 검사 | `scripts/lib/verify/acceptance.mjs` |
| 새 acceptance 항목은 기준·실패 테스트 커밋 뒤 구현 커밋 | `scripts/verify` red 확인 | `scripts/lib/verify/red.mjs` |
| 기본 브랜치 merge-base 대비 테스트를 줄이거나 skip하지 않는다 | `scripts/verify` 테스트 수 비교 | `scripts/lib/verify/test-count.mjs` |
| 빌드 파일의 프레임워크 버전이 레퍼런스 기준 버전(major.minor)과 같다 | `scripts/verify` 검사 `reference-versions` | `scripts/check-versions.mjs` |
| `TASKS.md` 항목마다 verify 필드를 둔다 | `scripts/verify` | `scripts/lib/verify/tasks.mjs` |
| In Progress 작업이 있으면 VERIFIED 전에 끝내지 않는다 | Claude Code Stop hook(`maxIterations`번 막은 뒤 허용, progress.md 기록) | `.claude/settings.json`, `scripts/lib/stop-hook.mjs` |
| 승인된 acceptance 항목의 `verify` 명령을 바꾸거나 항목을 지우지 않는다(사람 승인) | `scripts/verify` | `scripts/lib/verify/red.mjs` |
| 같은 실패가 `maxSameFailure`번 이어지면 멈추고 progress.md에 전제와 시도를 적는다 | `scripts/verify`(STOP 출력, `.pmaster/state/attempts.json`), Stop hook | `scripts/lib/verify/main.mjs` |
| 테스트의 단언을 지우거나 빈 검사를 넣지 않는다 | `scripts/audit-run`(land와 judge가 실행) | `scripts/lib/audit/` |
| 완료 판정은 작성자가 아닌 판정 agent가 기준 브랜치의 검사로 다시 낸다 | `judge` agent | `.claude/agents/judge.md` |
| 커밋·main 반영은 VERIFIED와 audit-run 통과 뒤에만, 기능 브랜치에서 | `scripts/land` | `scripts/lib/land.mjs` |
| 서로 다른 작업에서 반복된 실패와 사람이 말한 규칙은 검사나 안내 한 줄로 바꾸고, 재발 방지 변경은 기능 커밋과 별도 커밋으로 한다 | `scripts/verify`가 `.pmaster/mistakes.jsonl`에 기록, `scripts/mistakes due`, pmx-run 6절의 `pmx-correct` | `scripts/lib/mistakes.mjs`, `.claude/skills/pmx-correct/SKILL.md` |
| 새 검사는 기준 커밋에서 통과하고, 재현 입력만으로는 통과하며, 둘을 합치면 실패해야 넣는다 | `scripts/prove-check`(proof.md·proof.json) | `scripts/lib/prove-check.mjs` |
| 보호 경로(`.claude/`, `.github/`, `.githooks/`, `scripts/` 최상위·`scripts/lib/`, `workflow.*.json`, `.pmaster/state/`, 검사 설정)를 agent가 고치지 않는다. `acceptance.json`은 agent가 새 기준을 쓰고, 승인된 항목의 변경·삭제는 verify가 막는다 | PreToolUse guard(보조, 보호 경로를 바꾸는 패치의 `git apply`·`git am`·`patch` 포함), CODEOWNERS·CI(강제) | `scripts/lib/guard.mjs` |
| main·dev 직접 push·삭제, merge, force push, `--no-verify`, `core.hooksPath`·alias 변경, 배포 명령, `.env` 커밋을 하지 않는다 | guard, `.githooks/pre-push`·`pre-commit`, branch protection | `scripts/lib/guard.mjs`, `.githooks/` |

## Verification and Report

변경 범위에 맞는 최소 검증을 실행하고 실행하지 않은 검증을 통과했다고 작성하지 않는다. 작업을 끝내기 전에 `scripts/verify`(다른 프로젝트 폴더는 `--root <경로>`)를 실행하고, VERIFIED가 아니면 완료라고 보고하지 않는다. INCONCLUSIVE는 `scripts/doctor` 출력과 함께 사람에게 알린다. 기능·버그·리팩터링 작업은 `.claude/skills/pmx-run`의 절차(유형별 순서, 판정 agent, `scripts/land`)를 따르고, 증거 수집은 `.claude/skills/verify`의 순서(기준·실패 테스트 커밋 → 구현 커밋, 증거 수집, `progress.md` 기록)를 따른다. 판정 agent 절차는 `.claude/agents/judge.md`에 있다(다른 agent는 같은 절차를 사람이 지정한 별도 세션에서 실행한다). 완료 보고에는 수정 내용, 파일, 검증, 참고 문서·MCP, 남은 위험을 짧게 적는다.
