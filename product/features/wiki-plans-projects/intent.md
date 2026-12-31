# 새 프로젝트와 연결, 앱, 스택, GitHub의 기획서를 위키로(wiki-plans-projects) intent

- 상태: 자율 작업이 정함 (2026-12-31, 사람 검토 없음)
- 계기: TASKS.md T-250. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "새 프로젝트는 무엇을 묻고 무엇을 만드나", "기존 프로젝트에 무엇을 넣고 무엇을 건드리지 않나", "`.env` 파일은 언제 커밋되나", "AI에게 맡기는 단계는 어떤 설정이 되나", "Next.js 코드는 왜 이 폴더에 두나"를 위키에서 찾는다. 지금은 끝난 기능 15개의 기획서 27개에 흩어져 있다.
- 동작은 바뀌지 않는다. 문서와 테스트만 바꾼다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `architecture/new-project.md` (새로) | 설정 화면, 답 파일, 만드는 파일, 첫 커밋 | `scripts/lib/install/`의 `answers`, `wizard`, `cli`, `install`, `screen/frame`, `screen/text` |
| `architecture/adopt.md` (새로) | 기존 프로젝트 연결: 넣는 것, 건드리지 않는 것, 앱의 맨 위 `package.json`, 스키마 검사기 | `adopt.mjs`, `json-schema.mjs`, `check-config.mjs` |
| `architecture/env-files.md` (새로) | `.env` 파일을 읽고 커밋하는 규칙, 비밀 값 검사의 설정 | `env-files.mjs`, `check-secrets`, `.githooks/pre-commit` |
| `architecture/ai-level.md` (새로) | AI에게 맡기는 단계와 설정, 바꾼 설정을 커밋하는 법 | `git-config.mjs`, `pmx-config.mjs` |
| `architecture/nextjs-structure.md` (새로) | Next.js 앱의 폴더, 들어오는 길, lint 검사 | `templates/frontend/nextjs/`의 `eslint.rules.js`, `AGENTS.md` |
| `architecture/app-list.md`, `github-setup.md`, `split-work.md` | 빠진 것과 원본 표시만 더함 | 그대로 |
| `decisions/projects.md` (새로) | 고른 것, 버린 것, 이유, 정한 쪽 | 없음 |
| `lessons/projects.md` (새로) | 겪은 일, 고칠 때와 시험을 쓸 때 배운 것 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 914070dc의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다. T-240이 바꾼 모습(설치되는 문서)도 코드에서 본다.
- 시험 `scripts/test/stack-structure.test.mjs`가 읽던 `stack-structure/intent.md`는 새 페이지로 바꾼다. 확인하는 것은 그대로다.
- 기획서가 아닌 파일: `setup-wizard/demo.mjs`(화면 시안)는 지운다. 읽는 테스트와 문서가 없고 만들어진 설정 화면이 대신한다.

## 범위 밖
- 설치, 연결, 설정 명령, lint 규칙의 동작을 바꾸기
- 사용법 문서(`docs/pmaster/`)와 참고 문서(`docs/reference-code/`)를 고치기

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 새 프로젝트와 연결을 두 페이지로 나눔 (추정): 고치는 코드와 읽는 때가 다름
- `.env` 규칙과 AI에게 맡기는 단계는 각자 페이지로 둠 (추정): 설치가 아니라 매일 쓰는 코드의 규칙임
- `acceptance.json`이 없던 두 기능은 시험의 표에 적음 (추정): 다른 기능의 확인은 그대로 둠

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
