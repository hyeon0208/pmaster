---
description: 이슈, PR, 릴리즈 글의 틀이 어디서 와서 어느 프로젝트에 들어가나, scripts/land와 자율 작업이 PR 글을 올리기 전에 검사하는 것
paths:
  - scripts/lib/pr-body.mjs
  - scripts/lib/install/github/**
---
# 이슈, PR, 릴리즈 글의 틀

검토자가 코드를 읽지 않고도 무엇이 바뀌고 어디를 봐야 하는지 한눈에 알게 한다. AI가 여는 PR은 틀을 채운 글이다.

## 틀

원본은 `scripts/lib/install/github/<en|ko|zh>/`에 언어마다 있고, 프로젝트에는 `docsLanguage`의 것이 `.github/`에 들어간다. pmaster 자신의 `.github/`에는 한국어 것이 있다.

| 종류 | 파일 |
|---|---|
| PR | `pull_request_template.md` |
| 이슈 | `ISSUE_TEMPLATE/bug.md`, `ISSUE_TEMPLATE/feature.md` |
| 릴리즈 | `release_template.md` |

- 해당 없는 칸은 지우고, 확인하지 않은 것은 확인하지 않았다고 쓴다(`AGENTS.md`).
- PR 틀의 첫 줄 `<!-- pmaster:template -->`(`TEMPLATE_MARK`)로 pmaster의 틀인지 안다. 올리는 글에서는 뺀다.
- "자동 검사" 칸은 없다. PR을 열 때는 결과를 모르고, GitHub이 바로 아래에 실제 결과를 보여 준다.
- 틀을 고치면 세 언어를 함께 고친다. 구조가 같은지는 `scripts/test/writing-templates.test.mjs`가 본다.

## 어느 프로젝트에 들어가나

- 새 프로젝트는 모두 받는다. 연결한 프로젝트와 업데이트는 종류마다 **자기 것이 있으면** 그 종류를 넣지 않는다(`install.mjs`의 `ownTemplates`).

| 종류 | 자기 것으로 보는 것 (대소문자 무관) |
|---|---|
| PR | `.github/`, 맨 위, `docs/`의 파일이나 `PULL_REQUEST_TEMPLATE/` 폴더(`prTemplate`) |
| 이슈 | 같은 세 곳의 `ISSUE_TEMPLATE/` 폴더나 `issue_template` 파일 |
| 릴리즈 | `.github/release_template.md` |

- 이 판단은 적어 두지 않고 매번 다시 한다. 자기 것을 지우면 다음 업데이트에 pmaster의 틀이 들어온다.
- 설치 기록에 있는 종류는 프로젝트 것으로 세지 않는다. 그러지 않으면 pmaster가 넣은 틀이 다음 업데이트에서 지워진다.
- 그 뒤에는 pmaster가 계속 관리한다([0017](../../adr/0017-github-templates-stay-managed.md)). 틀이 없던 옛 릴리스를 계획할 때는 빈 목록이다.

## PR 글 (`scripts/lib/pr-body.mjs`)

글은 git이 무시하는 `.pmaster/pr/<작업>.md`에 쓰고 `scripts/land --body <파일>`로 준다. 검사는 verify보다 먼저 한다. 걸리면 아무것도 올리지 않고, 읽을 틀과 다시 실행할 명령을 알린다.

| 경우 | 움직임 |
|---|---|
| `git.needPR`이 false이거나 PR 틀이 없음 | 글을 요구하지 않음 |
| `--ci`, 또는 `autoCommit`과 `autoPush`가 true | 글로 PR을 열고 검사 결과(`--ci`는 CI 안내)를 접은 칸에 붙임(`withDetails`) |
| `autoCommit`(기본값)이나 `autoPush`가 false | 같은 글과 검사 결과를 `pr-body.md`에 쓰고, PR을 여는 명령을 사람에게 보여 줌 |
| 이미 열린 PR | `autoPush`가 true이면 `--body` 없이 다시 올릴 수 있고 글은 그대로. 주면 그 글로 바꿈. 사람이 고친 것도 바뀐다고 알림 |

막는 글(`bodyProblem`, `readBody`):

- 비어 있음
- 비밀값이 의심됨(`secretProblem`)
- pmaster의 틀을 쓰는데 틀에 있던 안내 주석이 그대로 남았거나 한 줄 요약이 비었음. 프로젝트 자기 틀이면 보지 않는다
- `.pmaster/pr/` 바로 안의 보통 `.md` 파일이 아님. 링크를 받으면 다른 파일이 올라갈 수 있다

자율 작업은 리더가 같은 자리에 쓴 글을 실행기가 올린다. 글이 없거나, 걸리거나, 비공개로 확인되지 않은 저장소에서 보안 내용이 있는 작업이면 짧은 글로 PR을 열고 까닭을 `log.jsonl`에 남긴다. PR을 막지는 않는다([보고서와 PR 본문](autonomous-report.md)).

## 한계

- 글이 읽기 좋은지, 내용이 맞는지는 기계가 보지 않는다.
- 릴리즈와 이슈의 글은 검사하지 않는다. 릴리즈를 만드는 자동화도 없다.
- 자율 작업의 아침 보고서는 이 틀을 쓰지 않는다. 자기 모양이 있다.

land의 나머지: [끝난 변경 올리기](landing.md). 왜 이렇게 했나: [결정](../decisions/design-and-guides.md).

원본: `product/features/writing-templates/`의 기획서(커밋 6eb4f2fb)
