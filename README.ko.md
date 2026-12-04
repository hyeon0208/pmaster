# pmaster
<!-- updated: 2026-12-04 -->

언어: [English](README.md) | 한국어 | [中文](README.zh.md)

## 소개

새 서비스의 공통 시작점이다. 이 저장소를 직접 서비스로 사용하지 말고, 복제해 초기화한다(초기화 도구는 pmx-init에서 제공 예정).

초기 템플릿이다. 서비스 저장소를 생성할 때 사용한 Git tag 또는 commit을 이 문서에 기록한다.

## 빠른 시작

새 프로젝트는 다른 폴더에 만든다: `scripts/pmx-init`(터미널 마법사) 또는 Claude Code의 `/pmx-start`(같은 질문을 대화로). `scripts/pmx-init --answers <파일> --out <폴더>`는 같은 답이면 같은 프로젝트를 만든다. 고른 스택과 그 스킬(`SKILLS.md`)·검사, 첫 커밋, git hook까지 들어가며 그 폴더에서 `npm ci`와 `scripts/verify`를 실행한다.

이미 있는 프로젝트는 `scripts/pmx-init --adopt <저장소>` 또는 `/pmx-adopt`로 연결한다. 기본은 미리 보기이고, `--yes`면 `chore/pmx-adopt` 브랜치에 pmaster 검사·hook·스킬을 쓴다. 프로젝트 코드는 바꾸지 않는다(`AGENTS.md`·`CLAUDE.md`·`.gitignore`에 줄만 덧붙임). 프로젝트의 테스트 명령은 `workflow.config.json`의 `checks`에 들어간다.

```sh
cd frontend && npm install && npm run check
cd ../backend && ./gradlew test
```

Terraform은 공급자와 환경이 결정된 뒤 해당 환경 디렉터리에서 검증한다.

백엔드 JVM 버전은 `PLAN.md`에서 서비스별로 승인한다. 템플릿 기본값은 Java 25이며, `backend/build.gradle.kts`, `backend/Dockerfile`, GitHub Actions가 같은 값으로 유지돼야 한다.

Spring Boot 공통 설정은 `backend/src/main/resources/application.yml`에 두고, 환경별 설정은 `application-local.yml`, `application-dev.yml`, `application-prod.yml`로 분리한다. 테스트는 `src/test/resources/application-test.yml`의 `test` 프로필을 사용한다.

루트 `.env.example`은 배포 환경 또는 로컬 실행 도구·IDE에서 주입할 외부 입력값의 계약이다. Spring Boot가 이 파일을 자동으로 읽지는 않으며, 실제 `.env`는 Git에 추가하지 않는다.

## 필요한 도구

`scripts/doctor`로 확인한다.

## 구조

* `frontend/`: 승인된 프론트엔드 프로필
* `backend/`: Kotlin Spring Boot API
* `design/`: 화면 디자인과 구현 메모가 있는 Pencil 파일
* `docs/`: ADR과 구현 레퍼런스
* `infra/`: 승인된 공급자용 Terraform
* `.github/`: CI와 배포 워크플로

## 동작 방식

[docs/how-it-works.ko.md](docs/how-it-works.ko.md)를 본다.

## 한계

- agent 쪽 guard(PreToolUse hook)는 명령을 글자로 읽는다. `node -e`, `python -c`, 스크립트 파일처럼 코드가 직접 쓰는 것은 통과한다. 실제로 막는 것은 git hook, CODEOWNERS, branch protection, CI다. GitHub가 없는 저장소(원격 없음, branch protection 없음)에서는 guard, git hook, 로컬 `scripts/verify`만 동작한다.
- `.pmaster/state/`(반복 횟수)는 git에 없어서 guard만 보호한다.
- `TASKS.md`에서 작업을 Completed로 옮기는 일은 hook이 검사하지 않는다. pmx-run은 VERIFIED 뒤에만 옮기고 CI가 verify를 다시 돌린다. `mainAutoCommit: false`이면 사람이 반영을 승인하기 전 구간은 검사가 없다.
- 디자인과 구현 스크린샷은 agent가 비교한다. 픽셀 비교는 하지 않는다.
- 테스트를 지우거나 승인된 acceptance 항목을 바꾸면 사람이 동의해도 verify는 계속 실패한다. 사람이 그 검사가 실패한 채로 merge한다. 예외를 주는 장치는 아직 없다.
- hook은 루트 `.claude/settings.json`에 등록되어 있다. 하위 폴더(예: `examples/example-domain`)에서 시작한 세션은 스킬과 judge agent는 찾지만 hook은 돌지 않아 guard와 Stop hook이 적용되지 않는다. 세션은 저장소 루트에서 시작하고 `--root <폴더>`를 넘긴다.
- agent 정의(`judge.md` 등)는 세션을 시작할 때 읽힌다. 고친 내용은 다음 세션부터 적용된다.
- 스킬·agent 파일은 Markdown이라 verify가 내용을 검사하지 않는다. 사람이 리뷰한다.
- 자가 교정은 실수를 verify 실패 시그니처로 묶는다. 식별자 이름이 들어가는 lint·타입 오류는 이름마다 시그니처가 달라서, 이름만 다른 반복은 같은 실수로 세지 않는다.
- 실수 기록(`.pmaster/mistakes.jsonl`)은 git에 없고 보호되지 않는다. 이미 강제되는지 판단과 수단 고르기는 agent 판단이다. `scripts/prove-check`는 새 검사가 재현을 잡고 기준에서 통과한다는 것만 보여 준다. 검사가 원인을 겨누는지는 `chore(correct)` 커밋을 리뷰하는 사람이 본다.

## 라이선스

MIT. [LICENSE](LICENSE)를 본다.
