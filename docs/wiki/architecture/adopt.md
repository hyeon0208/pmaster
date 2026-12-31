---
description: 기존 프로젝트에 pmaster를 연결하는 법(pmx-init --adopt): 미리 보기와 쓰기, 넣는 것과 건드리지 않는 것, 앱의 맨 위 package.json, 설정 검사기
paths:
  - scripts/lib/install/adopt.mjs
  - scripts/lib/json-schema.mjs
  - scripts/check-config.mjs
---
# 기존 프로젝트 연결 (`scripts/pmx-init --adopt`)

기존 코드, 테스트, 폴더, 의존성은 한 글자도 바꾸지 않고 pmaster의 검사, hook, 스킬을 붙인다. 묻고 설명하는 일은 `/pmx-adopt` 스킬이, 파일은 `adopt.mjs`가 한다.

```mermaid
flowchart LR
  T["checkTarget: 연결할 수 있나"] --> A["analyze: 답 초안과 물을 것"]
  A --> Q["사람이 답함 (/pmx-adopt)"] --> P["adoptPlan: 만들기, 덧붙이기, 건너뛰기, 거절"]
  P --> V["미리 보기 (기본)"]
  P -->|"--yes"| W["새 브랜치에 쓰고 그 파일만 스테이지"]
```

## 차례

1. `--print-answers`가 답 초안(JSON)을 stdout에, 스크립트가 정하지 못한 것(`To check`)을 stderr에 보인다. 답을 받기 전에는 `/pmx-adopt`가 다음으로 넘어가지 않는다. 스크립트가 막는 것은 아니다: `--yes`는 거절할 것이 없으면 `To check`가 남아 있어도 쓴다.
2. `--answers <파일>`은 미리 보기만 한다. 사람이 고친 답으로 돌려도, 그 답이 정하지 않은 것과 목록에서 뺀 앱을 다시 알린다(`editedNotes`).
3. `--yes`는 `chore/pmx-adopt` 브랜치를 만들어 쓰고, 쓴 파일만 스테이지하고, 둘이 같은지 견준다. 커밋하지 않고 hook도 켜지 않는다. 되돌리는 명령을 보인다. GitHub의 보호 규칙도 걸지 않는다: `main`에 합친 뒤 사람이 `scripts/pmx-config github`를 치라고 안내한다([GitHub에 올리기](github-setup.md)).

앱을 찾고 역할과 검사 명령을 제안하는 규칙(`findApps`, `proposeChecks`)은 [앱 목록](app-list.md)에 있다. 검사 명령은 앱의 `check`, 없으면 `test`이고 `npm init`이 적어 둔 빈 `test`는 세지 않는다.

| 연결하지 않는 때 | 까닭 |
|---|---|
| git 저장소의 맨 위가 아님, pmaster 안, 커밋이 없음, 브랜치 위가 아님 | 되돌릴 자리가 없음 |
| git이 아는 파일에 커밋하지 않은 변경 | 깨끗하게 되돌릴 수 없음 |
| `workflow.config.json`이나 `chore/pmx-adopt` 브랜치가 있음 | 이미 연결했거나 하던 중. 다시 맞추는 것은 업데이트 |

## 넣는 것과 건드리지 않는 것

| 파일 | 하는 일 |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `.gitignore`, 있는 `THIRD_PARTY_NOTICES.md` | 표시 사이에 줄만 덧붙임. `CLAUDE.md`에 `@AGENTS.md`가 없으면 그 줄은 파일 맨 앞(표시 밖)에 넣음 |
| `SKILLS.md`, `PLAN.md`, `product/`, `.nvmrc`, CODEOWNERS, 이슈·PR·릴리즈 틀 | 있으면 프로젝트의 것을 그대로 둠 |
| 맨 위 `package.json`과 lock | 있으면 그대로. 없을 때만 pmaster의 것을 만듦 |
| 그 밖에 같은 이름의 파일, 링크, 폴더 자리에 있는 파일, git이 무시하는 자리 | 거절. 하나라도 있으면 아무것도 쓰지 않음 |
| 자기 결정 기록, 주제 문서, 위키가 있는 프로젝트 | 위키와 문서 검사를 넣지 않고 그렇게 알림 |

- `AGENTS.md`에 넣는 블록(`agentsBlock`)은 그 프로젝트에 있는 것만 가리킨다: CI 파일은 `pmaster.yml`, 맨 위 `package.json`이 앱의 것이면 문서 검사는 `node scripts/check-docs.mjs`. 꺼진 검사의 줄은 뺀다. 기존 코드와 참고 문서가 다르면 기존 코드가 맞다고 적는다.
- pmaster의 `AGENTS.md`나 `ci.yml`에서 `adopt.mjs`가 찾아 바꾸는 문장을 고치면 연결이 실패하며 알린다. 두 곳을 함께 고친다.
- pmaster와 다른 점(`differences`)은 고치지 않고 `PLAN.md`에 적는다.
- `pmaster.yml`은 pmaster의 `ci.yml`에서 만든다. 설치할 폴더와 Java는 앱 목록과 검사에서 정한다. Java 버전은 빌드 파일 가운데 가장 높은 것이고, 찾지 못하면 25로 두고 알린다.
- 참고 문서는 복사하지 않는다. `/pmx-adopt`가 기존 코드를 가리키는 것을 새로 쓴다. 서버 코드가 있는 Next.js 앱이면 서버 규칙과 출처를 `Server` 절에 옮긴다. 입력 검사나 권한 확인이 없는 기존 코드는 본보기로 삼지 않고 사람에게 알린다.
- Next.js 앱이 서버도 맡으면 서버 스킬과 지침도 들어간다. Java 설치와 Kotlin 알림은 나오지 않는다. 서버 코드가 없으면 미리 넣지 않는다.

## 맨 위 `package.json`이 앱의 것일 때

- pmaster의 검사는 바깥 패키지를 쓰지 않으므로 앱의 의존성에 더할 것이 없다.
- `scripts/verify`는 앱의 npm 명령 이름을 거치지 않고 `node scripts/check-config.mjs`, `node scripts/check-docs.mjs`를 바로 돌린다. 앱이 그 이름을 갖고 있거나 바꿔도 검사가 빠지지 않는다. 연결한 프로젝트에서만 그렇다.
- `package-lock.json`이 없으면 CI의 `npm ci`가 실패한다고 미리 알린다. 앱의 npm 명령은 보호 경로가 아니라서 바뀌면 검토에서만 보인다.

## `scripts/` 잠금

연결한 프로젝트의 설정에는 `"adopted": true`가 있다. 그때 `scripts/`에서는 pmaster가 넣은 파일(`PMASTER_SCRIPTS`)과 `scripts/lib/`만 잠기고, 앱의 스크립트는 AI가 고칠 수 있다. CODEOWNERS도 같은 목록으로 만들고, `scripts/audit-run`과 자율 작업이 보호 경로가 바뀌었는지 볼 때도 이 표시를 따른다. 표시가 없거나 설정을 읽지 못하면 `scripts/` 맨 위 전부가 잠긴다. 설정 파일도 보호 경로라 AI가 표시를 넣지 못한다.

CI는 `npm ci` 뒤에 `scripts`, `.githooks`, `.github`, `.claude`와 설정 파일이 그대로인지 본다. 패키지의 설치 스크립트가 검사를 덮어쓴 채 판정하는 일을 막는다.

## 설정 검사기 (`json-schema.mjs`)

`npm run check:config`는 `workflow.schema.json`을 작은 검사기로 본다. 아는 키워드는 `type`, `enum`, `required`, `additionalProperties`, `properties`, `items`, `minItems`, `minimum`, `maximum`, `pattern`, `minLength`, `oneOf`다. 설명용 키워드(`title`, `description`, `default`, `markdownDescription` 등)는 검사하지 않고 넘긴다. 그 밖의 키워드가 스키마에 있으면 값과 상관없이 실패한다. 새 키워드가 필요하면 검사기에 먼저 더한다. 스키마로 적을 수 없는 것(앱 목록, 옛 git 키, 검토자 수의 범위)은 `check-config.mjs`가 본다.

## 이미 연결한 프로젝트

- 답 파일(`pmx-init.answers.json`)을 고치고 다음 업데이트를 받으면 맞는 스킬과 지침이 더해진다. 이미 최신이면 그 전에는 더해지지 않는다. 방법은 [설정 문서](../../pmaster/configuration.ko.md)에 있다.
- 답을 고치지 않은 프로젝트는 CI의 설치 줄까지 그대로다.

## 한계와 확인하지 않은 것

- pnpm과 yarn은 지원하지 않는다.
- 여러 앱을 설치하는 `pmaster.yml`을 GitHub Actions에서 실제로 돌려 보지는 않았다. 적힌 줄만 확인했다.

왜 이렇게 했나: [결정](../decisions/projects.md). 겪은 일: [배운 점](../lessons/projects.md).

원본: 기획서, 검토 기록과 진행 기록(커밋 914070dc) `product/features/adopt-root-package/`, `product/features/adopt-followup/`, `product/features/app-folders-connect/`, `product/features/connect-missed-apps/`, `product/features/nextjs-adopt/`
