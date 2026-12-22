---
description: Read when you wonder why the issue, pull request and release templates in .github/ stay managed by pmaster over updates, how a project's own template is told apart, or want to change who owns them.
---
# 0017 이슈·PR·릴리즈 템플릿은 pmaster가 계속 관리한다

- 날짜: 2026-12-22
- Status: accepted by hyeonjun
- 기능: `product/features/writing-templates/` (TASKS.md T-072)

## 맥락

검토자가 한눈에 보도록 이슈, PR, 릴리즈 템플릿을 모든 프로젝트에 넣는다. 프로젝트에는 이미 자기 템플릿이 있을 수 있고, pmaster의 템플릿은 앞으로도 나아진다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| pmaster가 계속 관리 | 나아진 템플릿이 업데이트로 전달됨 | 바꾸려면 설치된 프로젝트의 기록을 옮겨야 함 |
| 한 번 넣고 프로젝트 것으로 둠 | 단순함 | 옛 템플릿이 그대로 남음 |

## 결정

- 템플릿은 `.pmaster/installed.json`에 기록되는 pmaster 파일이다. 프로젝트가 고쳤으면 업데이트 때 다른 파일처럼 고르게 한다.
- 프로젝트에 같은 종류의 자기 템플릿이 있으면 그 종류는 넣지 않는다(`ownTemplates`). 이 판정은 기록하지 않고 매번 다시 한다. 자기 것을 지우면 다음 업데이트에 pmaster 것이 들어온다.
- 설치 기록에 있는 종류는 프로젝트 것으로 보지 않는다.

## 결과

- 언어마다 원본이 따로 있다(`scripts/lib/install/github/<언어>/`). 구조가 같은지는 `writing-templates.test.mjs`가 본다.
- PR 템플릿이 있는 프로젝트는 `scripts/land`에 채운 글(`--body`)이 필요하다.
