# app-folders-new progress

- 2026-12-27 task: T-207
- 2026-12-27 risky: 만들어지는 프로젝트의 검사와 CI의 모양이 바뀜
- 2026-12-27 approved: intent and acceptance (3 items) by hyeonjun
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 decision: 다시 기획하지 않고 기획 검토도 다시 하지 않음 — 사람이 "승인된 기획을 그대로 쓰고 다시 기획하지 마"라고 했고, 기획 검토는 3명이 끝냄(`../app-folders/cross-review.md`) (by 자율 작업)
- 2026-12-27 decision: 업데이트는 프로젝트를 보고 옛 구조와 새 구조를 가름. `apps` 목록이 있으면 화면 앱의 `path`를, 없으면 옛 이름 `frontend/`를 씀. 디자인 규칙은 `frontend/design/`이 있거나 설치 기록에 있으면 그 자리 — 기록의 모양을 바꾸지 않아도 되고, 검토자 3명의 의견이 같음 (by 자율 작업)
- 2026-12-27 decision: 만들어질 폴더는 "구성" 질문의 설명 상자에 보여 줌 — 고르기 전에 비교할 수 있음. 검토자 3명의 의견이 같음 (by 자율 작업)
- 2026-12-27 decision: 완료 기준의 "서버만 만들면 design/이 없음"은 설정 화면과 `/pmx-start`가 쓰는 `design: none`으로 봄. 답 파일에 화면 없이 `design: ai`를 적거나 `design`을 빼면(기본값 `ai`) 맨 위 `design/`이 생김 — 답 파일을 그대로 받기로 한 `no-design-question`의 결정과 지금 테스트를 따름. 검토자 3명의 의견이 같음 (by 자율 작업). 아래 검토 1회의 결정이 대신함
- 2026-12-27 decision: `apps` 목록이 없어도 `web/`이 있고 `frontend/`가 없으면 새 구조로 봄 — 사람이 목록을 지운 새 프로젝트의 CI가 없는 `frontend/`를 설치하지 않게 (by 자율 작업)
- 2026-12-27 decision: pmaster 저장소의 원본(`frontend/`, `templates/frontend/nextjs/`)은 옮기지 않고 만들 때 자리와 글 속의 이름을 바꿈 — 고칠 것이 가장 적고, 업데이트가 옛 자리의 파일을 같은 원본에서 만들 수 있음 (by 자율 작업)
- 2026-12-27 iteration 1: `app-new`, `app-screen`, `app-update` 테스트 12개가 구현 전에 실패하고 구현 뒤에 통과함. 옛 폴더 이름을 적은 테스트 파일 7개를 새 이름에 맞춤(테스트와 확인문을 줄이지 않음). 만든 React + Vite와 Next.js 프로젝트의 `web/`에서 `npm run check`가 통과함
- 2026-12-27 확인 못 함: 실제 Docker로 새 프로젝트의 `web` 서비스를 빌드하고 띄우는 것(React + Vite 프로젝트에서 `docker compose config`가 `web/`을 가리키는 것만 봄)
- 2026-12-27 확인 못 함: 만든 프로젝트에서 `scripts/verify --all` 전체를 돌리는 것(CI의 `projects.yml`이 돌림)
- 2026-12-27 decision: 화면이 없으면 답 파일의 `design`이 무엇이든 `design/`을 만들지 않음 — 완료 기준의 글자 그대로임. 답은 전처럼 `ai`로 받고 설정에도 그대로 적어 `no-design-question`의 기준도 지킴. 옛 프로젝트의 `frontend/design/` 규칙은 그대로 둠. `skill-chain`의 "화면 없음" 확인은 새 기준에 맞춰 바꿈 (by 자율 작업)
- 2026-12-27 decision: 업데이트가 쓰는 화면의 자리는 목록의 순서나 이름이 아니라, 만들 때의 구조(기록)와 프로젝트의 CI가 설치하는 폴더로 정함 — 화면 앱을 더 적어도 CI가 다른 앱으로 바뀌지 않음. 앞의 "화면 앱의 `path`" 결정을 고침 (by 자율 작업)
- 2026-12-27 iteration 2: 검토 1회의 지적을 고침(서버만일 때 `design/`, 화면 앱이 둘 이상일 때의 업데이트). 새 테스트 2개와 넓힌 확인이 고치기 전에 실패하거나(업데이트의 자리, 서버만) 전의 동작을 지키고, 고친 뒤 모두 통과함
