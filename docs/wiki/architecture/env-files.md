---
description: .env 파일을 누가 읽고 커밋할 수 있나, 일부러 커밋하는 파일(committedEnvFiles), 비밀 값 검사가 읽는 규칙과 그것을 지키는 법
paths:
  - scripts/lib/env-files.mjs
  - scripts/check-secrets
  - .githooks/pre-commit
---
# `.env` 파일과 비밀 값 검사

`.env` 파일은 이름이 `.env`이거나 `.env.`으로 시작하는 파일이다. `.example`로 끝나는 것은 아니다(`isEnvFile`). `.env.sample`과 `.env.template`은 `.env` 파일로 본다.

## 누가 무엇을 할 수 있나

| 하는 일 | 사람 | AI |
|---|---|---|
| 파일 도구로 읽고 쓰기(Read, Edit, Write, Grep, 경로를 받는 MCP 도구) | | guard가 막음 |
| Claude Code의 Bash로 읽고 쓰기 | | 막지 않음. `cp .env.example .env` 같은 보통 명령도 막히기 때문 |
| Codex의 셸로 읽고 쓰기 | | 명령에 적힌 이름으로 판단해 막음(Codex에는 파일 도구가 없음) |
| 이름을 적어 `git add` | 됨 | guard가 막음 |
| `committedEnvFiles`에 적은 파일 커밋 | 됨 | pre-commit이 막음 |
| 그 밖의 `.env` 파일 커밋 | pre-commit이 막음 | pre-commit이 막음 |

- `committedEnvFiles`는 `workflow.config.json`의 맨 위에 둔다. private 저장소에 운영 설정을 일부러 두는 프로젝트를 위한 것이다. 맨 위에서 본 경로를 적고 `./`나 `..`은 받지 않는다. `git` 블록 안에 두지 않은 것은 `pmx-init --mode`가 그 블록을 다시 쓰기 때문이다.
- guard는 이 목록을 읽지 않는다. 목록에 있어도 AI는 읽고 쓰고 더하지 못한다.
- pre-commit은 `CLAUDECODE`나 `CODEX_THREAD_ID`가 있으면 AI의 커밋으로 본다. guard는 AI가 이 표시를 지우는 명령을 막는다(`envBashBlock`, `envCodeBlock`).
- 폴더 전체를 찾는 Grep은 그 안에 `.env` 파일이 있으면 막힌다. `type`이나, 그 파일에 맞지 않는 `glob`을 주면 된다. 저장소 밖에서는 그 폴더 한 단계만 본다: 홈 폴더를 다 훑으면 hook이 멈춘 듯 느려진다.

이것은 실수를 막는 겹이지 경계가 아니다. 경계는 사람의 검토와 CODEOWNERS다.

## 비밀 값 검사 (`scripts/check-secrets`)

pre-commit(스테이지한 것), pre-push와 CI(커밋 범위)가 gitleaks를 돌린다.

- 규칙은 검사받는 프로젝트의 `.gitleaks.toml`이고, 없으면 gitleaks의 기본 규칙이다. `committedEnvFiles`가 있으면 그 파일들을 뺀 규칙을 임시 파일로 만든다(`gitleaksConfig`): 프로젝트의 규칙을 다른 설정으로 감싸지 않고 **그 글 뒤에 덧붙인다**. 감싸면 다른 파일을 이어받는 설정에서 기본 규칙이 빠진다. 옛 `[allowlist]`는 같은 뜻의 `[[allowlists]]`로 바꾼다.
- 상대 경로를 맞게 읽도록 프로젝트의 맨 위에서 돈다.
- 커밋은 따로 만든 git 폴더에서 읽는다([0023](../../adr/0023-judged-in-a-repository-of-its-own.md), [판정하는 저장소](autonomous-judging.md)). 읽지 못하면 통과하지 않는다.
- 커밋하지 않은 규칙으로 검사하면 CI와 다를 수 있다고 알린다(`uncommittedRules`).

`.gitleaks.toml`, `.gitleaksignore`와 `.gitleaks.toml`이 이어받는 파일(다섯 단계까지)은 보호 경로다: 한 줄로 검사를 끌 수 있다. 이어받는 파일은 프로젝트마다 달라 CODEOWNERS에는 넣지 못한다.

## 한계

- 검사는 `committedEnvFiles`의 내용을 보지 않는다. GitHub에 처음 올릴 때 그 이름을 보인다([GitHub에 올리기](github-setup.md)).
- Grep이 폴더를 볼 때, 그 안에 든 다른 저장소와 git이 무시하는 폴더 속의 `.env` 파일까지 다 알지는 못한다.
- 스크립트 파일이나 다른 언어의 프로그램 안에서 일어나는 일은 보지 못한다.

왜 이렇게 했나: [결정](../decisions/projects.md). 겪은 일: [배운 점](../lessons/projects.md).

원본: 기획서와 검토 기록(커밋 914070dc) `product/features/adopt-followup/`
