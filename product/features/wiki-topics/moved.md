# 원본의 어느 줄이 어디로 갔나

원본은 커밋 7a929c8의 다섯 파일이다. 주제 문서의 머리말(`description`, `paths`)은 줄로 세지 않았고, `paths`는 모두 새 페이지에 있다. "바꾼 것"이 비어 있으면 문장을 그대로 옮겼다. "알려진 한계"라는 제목은 "한계"로 줄였다. 빈 줄과 제목은 이웃한 줄에 붙여 세었다. 고치지 않은 빈틈에서 뺀 방법은 여기에도 적지 않는다.

7a929c8 뒤에 main이 원본에 더한 한 문장(T-086, 커밋 36af8c9, `status-and-resume.md` 54줄의 끝: `land --ci`가 겹친 번호를 먼저 본다)도 `docs/wiki/architecture/status-and-resume.md`에 그대로 옮겼다.

| 원본 | 줄 | 내용 | 바꾼 것 | 옮긴 곳 |
|---|---|---|---|---|
| `docs/topics/pmx-update.md` | 11-56 | 소개, 흐름, 파일 종류, 고를 것, `.gitignore` 블록, `docs/raw/`, 기준 내용, 기록 | 소개 뒤에 나눈 두 쪽의 링크를 더함 | `docs/wiki/architecture/pmx-update.md` |
| `docs/topics/pmx-update.md` | 57-64 | 안전장치: 서명된 태그, 약해지는 변경, 알림만, 반영하는 사람, 준비 worktree, 원본 | "아래 서명 열쇠"를 링크로 | `docs/wiki/architecture/pmx-update-safety.md` |
| `docs/topics/pmx-update.md` | 65-71 | 안전장치: 예전 답변 파일, 목차, 프로젝트의 `docs/wiki/`, 반영 위치, 의존성 설치, 기록 없는 프로젝트 | "반영할 때의 규칙" 절로. 자율 작업 쪽의 경로를 링크로 | `docs/wiki/architecture/pmx-update.md` |
| `docs/topics/pmx-update.md` | 72-80 | 서명 열쇠 (사람) | 관련 쪽의 링크를 더함 | `docs/wiki/operations/release-signing.md` |
| `docs/topics/pmx-update.md` | 81-84 | 세션 시작 알림 |  | `docs/wiki/architecture/pmx-update.md` |
| `docs/topics/pmx-update.md` | 85-87 | 한계: 머리말 없는 옛 기록 |  | `docs/wiki/architecture/pmx-update.md` |
| `docs/topics/pmx-update.md` | 88-90 | 한계: 준비 worktree의 git 규칙, CLAUDECODE | 넘어가는 방법을 빼고 막지 못하는 것만 옮김 | `docs/wiki/architecture/pmx-update-safety.md` |
| `docs/topics/pmx-update.md` | 91 | 한계: 테스트 릴리스 |  | `docs/wiki/architecture/pmx-update.md` |
| `docs/topics/pmx-update.md` | 92-93 | 한계: 약해지는 변경이 잡는 것, CI 비교 |  | `docs/wiki/architecture/pmx-update-safety.md` |
| `docs/topics/pmx-update.md` | 94-95 | 한계: 기록 없는 adopt 프로젝트, 새 버전 코드로 계획한 기준 |  | `docs/wiki/architecture/pmx-update.md` |
| `docs/topics/protected-approval.md` | 7-38 | 소개, 흐름, 규칙 |  | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 39 | 업데이트의 반영과 준비 worktree | 옛 경로를 링크로 | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 40-48 | 보호 경로의 표, ⚠ 목록, 연결한 프로젝트 |  | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 49-50 | 한계: guard를 거치지 않는 변경, 창에 대신 답하는 hook | 넘어가는 방법을 빼고 막지 못하는 것만 옮김 | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 51 | 한계: 창에 보이는 글 | 본 것은 "한계"에, 보지 않은 것은 "확인하지 않은 것" 절에 나눔 | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 52 | 한계: "다시 묻지 않기" | "확인하지 않은 것" 절로 | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 53-54 | 한계: `core-closure`, 대소문자만 다른 경로 |  | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 55 | 한계: auto 모드의 분류기, mod | "확인하지 않은 것" 절로 | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/protected-approval.md` | 56 | 한계: 쉬운 말 요약 |  | `docs/wiki/architecture/protected-approval.md` |
| `docs/topics/status-and-resume.md` | 14-63 | 소개, 흐름, 보여 주는 것, 단계, 이어 하기 |  | `docs/wiki/architecture/status-and-resume.md` |
| `docs/topics/status-and-resume.md` | 64-66 | 한계: 실제 창에서 시험하지 않음 | "확인하지 않은 것" 절로 | `docs/wiki/architecture/status-and-resume.md` |
| `docs/topics/status-and-resume.md` | 67-69 | 한계: 알아듣는 말, 다른 브랜치 찾기, 손으로 만든 테스트 자료 |  | `docs/wiki/architecture/status-and-resume.md` |
| `docs/topics/status-and-resume.md` | 70 | 한계: 이 문서는 새 프로젝트에 복사하지 않음 |  | 옮기지 않음: 위키 페이지는 모두 새 프로젝트에 들어가지 않고, `pages-in-wiki` 테스트가 본다 |
| `docs/topics/status-and-resume.md` | 71 | 한계: 하위 프로젝트 |  | `docs/wiki/architecture/status-and-resume.md` |
| `docs/topics/status-and-resume.md` | 72 | 결정 기록 | 번호를 링크로 | `docs/wiki/architecture/status-and-resume.md` |
| `docs/project/features.md` | 1-6 | 제목, 소개, 표의 머리 | 한국어로. 만들 때의 기록이고 지금 코드와 견주지 않았다는 문단을 더함 | `docs/wiki/features/built-features.md` |
| `docs/project/features.md` | 7-29 | 기능 23개 | 한국어로. verify-loop, agent-flow, fewer-interventions, reference-en, cross-review, review-unify, docs-guard, service-wiki의 묻기, wiki-frame의 줄에 "뒤에 바뀜"을, skill-chain에는 결정 기록 0004의 설명을 더함 | `docs/wiki/features/built-features.md` |
| `docs/project/experiments.md` | 1-42 | 준비, 결과, 자세히, 뒤의 기능에 준 영향 | 한국어로. 어디까지 다시 시험했는지와 결정 기록 0001·0004의 링크를 더함 | `docs/wiki/architecture/claude-code-behavior.md` |
