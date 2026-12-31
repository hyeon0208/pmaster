# 옮긴 기록(wiki-plans-projects)

원본(`product/features/`의 27개 파일, 커밋 914070dc)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 설정 화면의 "작업 방식"(지금은 "AI가 어디까지"), 연결의 답 파일(지금은 `frontend`, `backend` 대신 `apps`), 여러 Next.js 앱(지금은 고르지 않고 모두 적음), 서버 코드가 있다는 기록(지금은 앱의 `server` 역할), AI 세션을 아는 법(지금은 Codex도), 검사기가 아는 키워드(지금은 `minLength`도), 보호 경로 목록의 자리(지금은 `scripts/lib/protected-paths.mjs`).
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)이 적힌 것은 원문이 거기에 있다. 원본이 말하는 `docs/configuration.md`는 지금 `docs/pmaster/configuration.md`다.
- 기획서가 아닌 파일: `setup-wizard/demo.mjs`(화면 시안)는 원본과 함께 지운다. 커밋 914070dc에 있다.
- `release-v2-1-0`에는 기획서가 없고 진행 기록만 있어 옮길 것이 없다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `setup-wizard/intent.md` | 1-3 | 제목, 상태, 기준 파일을 두는 때 | 옮기지 않음: 기획의 절차. 지금 기준은 `product/features/setup-wizard/acceptance.json`에 있음 |
| `setup-wizard/intent.md` | 4-14 | 무엇을 누구에게, 성공 기준 일곱 | `docs/wiki/architecture/new-project.md`의 "설정 화면", "답 파일" |
| `setup-wizard/intent.md` | 15-26 | 결정표, 인터뷰 생략 | `docs/wiki/decisions/projects.md`의 "설정 화면 (T-101)", `docs/adr/0026` |
| `setup-wizard/intent.md` | 27-29 | 모양의 기준이 된 시험판 | 옮기지 않음: 만들어진 설정 화면이 대신함. 시험판(`demo.mjs`)은 원본과 함께 지움 |
| `setup-wizard/intent.md` | 30-46 | 질문의 차례와 답이 들어가는 곳 | `docs/wiki/architecture/new-project.md`의 "설정 화면", "답 파일". 작업 방식의 질문은 뒤에 `docs/wiki/architecture/ai-level.md`의 "새 프로젝트와 연결"이 대신함 |
| `setup-wizard/intent.md` | 47-49 | 왜 | `docs/wiki/decisions/projects.md`의 "설정 화면 (T-101)" |
| `setup-wizard/intent.md` | 50-55 | 범위 밖 | 옮기지 않음: 그때 작업의 범위. 자동 병합은 뒤에 이 화면에서 고르게 됨(`docs/wiki/architecture/ai-level.md`) |
| `setup-wizard/intent.md` | 56-58 | 용어 구성 | `docs/wiki/architecture/new-project.md`의 "설정 화면" |
| `setup-wizard/intent.md` | 59-63 | 한 기준은 QUESTIONS, 터미널이 아니면 답 파일 | `docs/wiki/architecture/new-project.md`의 "파일이 맡는 일", "답 파일" |
| `setup-wizard/intent.md` | 64-70 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "설정 화면 (T-101)", `docs/wiki/architecture/new-project.md`의 "설정 화면" |
| `setup-wizard/intent.md` | 71-74 | 되돌리기 어려운 결정: 화면 도구 | `docs/adr/0026` |
| `setup-wizard/cross-review.md` | 1-20 | 검토의 자리와 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `setup-wizard/cross-review.md` | 21-25 | 터미널 망가짐, 파일 경로, 폴더, 백스페이스, 테스트 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/new-project.md`의 "설정 화면", `docs/wiki/decisions/projects.md`의 "설정 화면 (T-101)" |
| `setup-wizard/cross-review.md` | 26-30 | README 그림, 쓰지 않는 코드, 재검토 | 옮기지 않음: 그때 고치고 끝남. 그림의 지금 상태는 `docs/wiki/architecture/new-project.md`의 "한계와 확인하지 않은 것" |
| `init-identity/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `init-identity/intent.md` | 6-14 | 무엇이 잘못됐나 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/new-project.md`의 "첫 커밋" |
| `init-identity/intent.md` | 15-18 | 고침 | `docs/wiki/architecture/new-project.md`의 "첫 커밋" |
| `init-identity/intent.md` | 19-22 | 범위 밖: includeIf | `docs/wiki/architecture/new-project.md`의 "한계와 확인하지 않은 것" |
| `init-identity/intent.md` | 23-27 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "새 프로젝트의 첫 커밋 (T-155, AI, 2026-12-25)" |
| `init-identity/intent.md` | 28-30 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 내용이 없음 |
| `app-folders/intent.md` | 1-4 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `app-folders/intent.md` | 5-12 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/app-list.md`의 첫 문단, `docs/wiki/architecture/app-list.md`의 "규칙", "목록이 없는 프로젝트", "새 프로젝트", "기존 프로젝트를 연결할 때" |
| `app-folders/intent.md` | 13-27 | 결정표, 인터뷰 생략 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/adr/0045`, `docs/adr/0048`, `docs/adr/0049` |
| `app-folders/intent.md` | 28-41 | 목록의 모양과 path, roles | `docs/wiki/architecture/app-list.md`의 첫 문단, `docs/wiki/architecture/app-list.md`의 "규칙", "목록이 틀렸을 때". 적는 법은 `docs/pmaster/configuration.ko.md`에 있음 |
| `app-folders/intent.md` | 42-44 | 읽는 곳은 하나, 스택 표 | `docs/wiki/architecture/app-list.md`의 "규칙", `docs/wiki/architecture/app-list.md`의 첫 문단 |
| `app-folders/intent.md` | 45-58 | 목록을 읽는 것 | `docs/wiki/architecture/app-list.md`의 "흐름", "규칙", "목록이 틀렸을 때" |
| `app-folders/intent.md` | 59-63 | 앱이 없을 때, check:api, 검사 없는 앱 | `docs/wiki/architecture/app-list.md`의 "규칙", "목록이 틀렸을 때" |
| `app-folders/intent.md` | 64-73 | 새 프로젝트의 폴더, 디자인 폴더 | `docs/wiki/architecture/app-list.md`의 "새 프로젝트", "디자인 폴더", `docs/adr/0049` |
| `app-folders/intent.md` | 74-75 | 직접 더하는 스킬의 자리 | 옮기지 않음: 만들어진 프로젝트의 디자인 지침(`frontend/design/AGENTS.md`에서 만듦)이 말함 |
| `app-folders/intent.md` | 76-79 | compose 이름, CI, 설정 화면 | `docs/wiki/architecture/new-project.md`의 "만드는 파일 (`install.mjs`)", "설정 화면" |
| `app-folders/intent.md` | 80-85 | 이미 있는 프로젝트 | `docs/wiki/architecture/app-list.md`의 "목록이 없는 프로젝트", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders/intent.md` | 86-91 | 연결 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/architecture/adopt.md`의 "차례" |
| `app-folders/intent.md` | 92-94 | 왜 | `docs/adr/0045` |
| `app-folders/intent.md` | 95-103 | 범위 밖 | `docs/wiki/architecture/app-list.md`의 "한계". 나머지는 그때 작업의 범위이고, 참고 문서의 폴더 이름은 `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders/intent.md` | 104-109 | 용어 앱과 역할 | `docs/wiki/architecture/app-list.md`의 첫 문단 |
| `app-folders/intent.md` | 110-119 | 나누기 | 옮기지 않음: 끝난 작업의 차례. PR 셋으로 나눈 것은 `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders/intent.md` | 120-124 | 결정 셋 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/adr/0048`, `docs/adr/0049` |
| `app-folders/intent.md` | 125-137 | AI가 정한 것 열 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/wiki/architecture/app-list.md`의 "규칙", "디자인 폴더", "한계", `docs/wiki/architecture/new-project.md`의 "만드는 파일 (`install.mjs`)" |
| `app-folders/intent.md` | 138-142 | 되돌리기 어려운 결정 셋 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/adr/0045`, `docs/adr/0048`, `docs/adr/0049` |
| `app-folders/cross-review.md` | 1-16 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `app-folders/cross-review.md` | 17-34 | Codex의 의견 | 옮기지 않음: 의견의 원문. 받은 것과 받지 않은 것은 아래 표에 있음 |
| `app-folders/cross-review.md` | 35-40 | 판단의 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `app-folders/cross-review.md` | 41-49 | 받은 지적: 앱 판별, 경로, 호환, audit-run, 디자인 | `docs/wiki/architecture/app-list.md`의 "규칙", "목록이 틀렸을 때", "목록이 없는 프로젝트", "디자인 폴더", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders/cross-review.md` | 50-55 | 받은 지적: 나누기, 모르는 스택, 불확실하면 멈춤, 설정 모양 | `docs/wiki/architecture/app-list.md`의 "목록이 틀렸을 때", `docs/wiki/architecture/adopt.md`의 "차례", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/adr/0048`, `docs/adr/0049` |
| `app-folders/cross-review.md` | 56-64 | 새로 본 대안 | 옮기지 않음: 연결을 뒤로 미룬 차례는 끝난 일. `stack`에 위치만 더하기는 `docs/adr/0045`에서 버림 |
| `app-folders-list/intent.md` | 1-4 | 제목, 상태, 전체 기획 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `app-folders-list/intent.md` | 5-9 | 한 장 요약 | `docs/wiki/architecture/app-list.md`의 "흐름", "규칙" |
| `app-folders-list/intent.md` | 10-12 | 승인된 완료 기준을 쓰는 법 | 옮기지 않음: 그때 작업의 절차. 기준은 `product/features/app-folders-list/acceptance.json`에 있음 |
| `app-folders-list/intent.md` | 13-15 | 다른 조각과의 약속 | 옮기지 않음: 끝난 작업 사이의 차례 |
| `app-folders-list/intent.md` | 16-18 | 범위 밖 | 옮기지 않음: 전체 기획(`app-folders/intent.md`의 95-102)을 가리키기만 함 |
| `app-folders-list/intent.md` | 19-24 | 용어 앱과 역할 | `docs/wiki/architecture/app-list.md`의 첫 문단 |
| `app-folders-list/intent.md` | 25-28 | AI가 정한 것 | 옮기지 않음: 전체 기획을 가리키기만 함 |
| `app-folders-list/intent.md` | 29-31 | 되돌리기 어려운 결정 셋 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/adr/0045`, `docs/adr/0048`, `docs/adr/0049` |
| `app-folders-new/intent.md` | 1-4 | 제목, 상태, 전체 기획 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `app-folders-new/intent.md` | 5-9 | 한 장 요약 | `docs/wiki/architecture/new-project.md`의 "만드는 파일 (`install.mjs`)", "설정 화면", `docs/wiki/architecture/app-list.md`의 "새 프로젝트" |
| `app-folders-new/intent.md` | 10-12 | 승인된 완료 기준을 쓰는 법 | 옮기지 않음: 그때 작업의 절차. 기준은 `product/features/app-folders-new/acceptance.json`에 있음 |
| `app-folders-new/intent.md` | 13-15 | 다른 조각과의 약속 | 옮기지 않음: 끝난 작업 사이의 차례 |
| `app-folders-new/intent.md` | 16-18 | 범위 밖 | 옮기지 않음: 전체 기획(`app-folders/intent.md`의 95-102)을 가리키기만 함 |
| `app-folders-new/intent.md` | 19-26 | 용어 앱과 역할 | `docs/wiki/architecture/app-list.md`의 첫 문단 |
| `app-folders-new/intent.md` | 27-30 | AI가 정한 것 | 옮기지 않음: 전체 기획을 가리키기만 함 |
| `app-folders-new/intent.md` | 31-33 | 되돌리기 어려운 결정 셋 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/adr/0045`, `docs/adr/0048`, `docs/adr/0049` |
| `app-folders-connect/intent.md` | 1-4 | 제목, 상태, 전체 기획 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `app-folders-connect/intent.md` | 5-9 | 한 장 요약 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/architecture/adopt.md`의 "차례" |
| `app-folders-connect/intent.md` | 10-12 | 승인된 완료 기준을 쓰는 법 | 옮기지 않음: 그때 작업의 절차. 기준은 `product/features/app-folders-connect/acceptance.json`에 있음 |
| `app-folders-connect/intent.md` | 13-15 | 다른 조각과의 약속 | 옮기지 않음: 끝난 작업 사이의 차례 |
| `app-folders-connect/intent.md` | 16-18 | 범위 밖 | 옮기지 않음: 전체 기획(`app-folders/intent.md`의 95-102)을 가리키기만 함 |
| `app-folders-connect/intent.md` | 19-26 | 용어 앱과 역할 | `docs/wiki/architecture/app-list.md`의 첫 문단 |
| `app-folders-connect/intent.md` | 27-30 | AI가 정한 것 | 옮기지 않음: 전체 기획을 가리키기만 함 |
| `app-folders-connect/intent.md` | 31-33 | 되돌리기 어려운 결정 셋 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/adr/0045`, `docs/adr/0048`, `docs/adr/0049` |
| `app-folders-connect/questions.md` | 1-4 | 무엇을 정하나 | 옮기지 않음: 질문의 배경. 지금 동작은 `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때" |
| `app-folders-connect/questions.md` | 5-9 | apps와 frontend, backend의 관계 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders-connect/questions.md` | 10-14 | 맨 위 앱의 검사 경로 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders-connect/questions.md` | 15-19 | 명령이 하나도 없을 때 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders-connect/questions.md` | 20-27 | 무엇을 앱으로 보나 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `app-folders-connect/questions.md` | 28-31 | 옛 프로젝트의 CODEOWNERS | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)" |
| `connect-missed-apps/intent.md` | 1-5 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `connect-missed-apps/intent.md` | 6-13 | 무엇이 잘못됐나 | `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `connect-missed-apps/intent.md` | 14-19 | 고침 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때" |
| `connect-missed-apps/intent.md` | 20-24 | 범위 밖 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때"(옛 답 파일은 전과 같음) |
| `connect-missed-apps/intent.md` | 25-29 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "앱 목록과 폴더 (T-188, T-207, T-208, T-218)", `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때" |
| `connect-missed-apps/intent.md` | 30-32 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 내용이 없음 |
| `connect-missed-apps/cross-review.md` | 1-15 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `connect-missed-apps/cross-review.md` | 16-23 | Codex의 의견 | 옮기지 않음: 의견의 원문. 판단은 아래 표에 있음 |
| `connect-missed-apps/cross-review.md` | 24-29 | 판단의 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `connect-missed-apps/cross-review.md` | 30-33 | 라이브러리, workspace, Android, Spring 모듈 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `connect-missed-apps/cross-review.md` | 34-35 | 기록 고치기, 옛 Node | `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `connect-missed-apps/cross-review.md` | 36-43 | 새로 본 대안(비어 있음) | 옮기지 않음: 내용이 없음 |
| `nextjs-adopt/intent.md` | 1-8 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `nextjs-adopt/intent.md` | 9-25 | 한 장 요약과 결정표 | `docs/wiki/decisions/projects.md`의 "Next.js 앱 연결과 지침 (T-065, T-133)", `docs/wiki/architecture/adopt.md`의 "넣는 것과 건드리지 않는 것", `docs/adr/0028` |
| `nextjs-adopt/intent.md` | 26-39 | 왜: 견본 넷의 결과 | `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `nextjs-adopt/intent.md` | 40-41 | 경로로 고르지 않는 까닭 | `docs/adr/0028` |
| `nextjs-adopt/intent.md` | 42-50 | 앱 찾기 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때". 여럿이면 하나를 고르던 것은 지금 모두 목록에 적음 |
| `nextjs-adopt/intent.md` | 51-57 | 서버 코드 찾기 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때" |
| `nextjs-adopt/intent.md` | 58-62 | 묻기 | `docs/wiki/architecture/adopt.md`의 "차례" |
| `nextjs-adopt/intent.md` | 63-68 | 설치: Java, 알림, 설치 줄 | `docs/wiki/architecture/adopt.md`의 "넣는 것과 건드리지 않는 것", `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때" |
| `nextjs-adopt/intent.md` | 69-73 | 단계 스킬이 읽는 지침 | `docs/adr/0028`, `docs/wiki/architecture/nextjs-structure.md`의 "고칠 때" |
| `nextjs-adopt/intent.md` | 74-75 | 참고 문서의 Server 절 | `docs/wiki/architecture/adopt.md`의 "넣는 것과 건드리지 않는 것" |
| `nextjs-adopt/intent.md` | 76-89 | 서버 쪽 참고 문서 | `docs/wiki/architecture/nextjs-structure.md`의 "고칠 때". 규칙과 출처는 `docs/reference-code/frontend/nextjs/server/`에 있음 |
| `nextjs-adopt/intent.md` | 90-93 | 이미 연결한 프로젝트 | `docs/wiki/architecture/adopt.md`의 "이미 연결한 프로젝트" |
| `nextjs-adopt/intent.md` | 94-97 | 바꿀 보호 파일 | 옮기지 않음: 그때의 승인 목록 |
| `nextjs-adopt/intent.md` | 98-105 | 범위 밖 | 옮기지 않음: 그때 작업의 범위. 정하지 않은 것은 `docs/wiki/architecture/nextjs-structure.md`의 "아직 없는 것" |
| `nextjs-adopt/intent.md` | 106-114 | 용어 없음, 결정 | 옮기지 않음: 결정표를 가리키기만 함 |
| `nextjs-adopt/intent.md` | 115-121 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "Next.js 앱 연결과 지침 (T-065, T-133)", `docs/wiki/architecture/adopt.md`의 "넣는 것과 건드리지 않는 것" |
| `nextjs-adopt/intent.md` | 122-124 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 내용이 없음 |
| `nextjs-adopt/cross-review.md` | 1-20 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `nextjs-adopt/cross-review.md` | 21-22 | 늘 모두 읽기, Kotlin 파일 | `docs/adr/0028` |
| `nextjs-adopt/cross-review.md` | 23-25 | 서버 표시, 새 파일, 연결한 앱의 지침 | `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/architecture/adopt.md`의 "넣는 것과 건드리지 않는 것" |
| `nextjs-adopt/cross-review.md` | 26-30 | 설치 줄, React + Vite, 업데이트, 답을 적을 곳 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/adopt.md`의 "이미 연결한 프로젝트". 답은 지금 앱의 역할로 적음 |
| `nextjs-adopt/cross-review.md` | 31-50 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `nextjs-adopt/cross-review.md` | 51-55 | 코드 지적: CI가 바뀜, src의 서버 코드, 다른 서버, lock, 앱의 폴더 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/app-list.md`의 "기존 프로젝트를 연결할 때", `docs/wiki/architecture/adopt.md`의 "이미 연결한 프로젝트" |
| `nextjs-adopt/cross-review.md` | 56 | 캐시 규칙이 더 엄격함 | `docs/wiki/decisions/projects.md`의 "Next.js 앱 연결과 지침 (T-065, T-133)" |
| `nextjs-adopt/cross-review.md` | 57 | 새 세션 안내 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/split-work.md`의 "open" |
| `nextjs-adopt/cross-review.md` | 58-59 | 같은 파일을 여러 번 읽음 | 옮기지 않음: 고친 뒤 끝난 구현 이야기 |
| `nextjs-handoff/intent.md` | 1-6 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `nextjs-handoff/intent.md` | 7-10 | 무엇이 잘못됐나 | `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `nextjs-handoff/intent.md` | 11-14 | 고침 | `docs/wiki/architecture/split-work.md`의 "open" |
| `nextjs-handoff/intent.md` | 15-18 | 범위 밖 | `docs/wiki/architecture/split-work.md`의 "open"(지침이 없는 스택은 말없이 뺌) |
| `nextjs-handoff/intent.md` | 19-22 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "Next.js 앱 연결과 지침 (T-065, T-133)" |
| `nextjs-handoff/intent.md` | 23-25 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 내용이 없음 |
| `stack-structure/intent.md` | 1-4 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `stack-structure/intent.md` | 5-14 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/nextjs-structure.md`의 첫 문단, `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)", "고칠 때", `docs/wiki/architecture/new-project.md`의 "설정 화면" |
| `stack-structure/intent.md` | 15-29 | 결정표, 인터뷰 생략 | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)", `docs/adr/0040` |
| `stack-structure/intent.md` | 30-53 | 새 구조와 파일의 이름 | `docs/wiki/architecture/nextjs-structure.md`의 첫 표. 함수 이름과 예시는 `docs/reference-code/frontend/nextjs/`에 있음 |
| `stack-structure/intent.md` | 54-67 | 들어오는 곳 | `docs/wiki/architecture/nextjs-structure.md`의 "들어오는 길", `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)" |
| `stack-structure/intent.md` | 68-76 | 자동 검사 셋과 server-only | `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)" |
| `stack-structure/intent.md` | 77-107 | 공식 규칙, 권장, 우리 관례 | `docs/wiki/architecture/nextjs-structure.md`의 "들어오는 길", `docs/adr/0040`. 규칙마다의 출처는 `docs/reference-code/frontend/nextjs/`에 있음 |
| `stack-structure/intent.md` | 108-114 | 막히는 점: 비동기 화면 | `docs/wiki/architecture/nextjs-structure.md`의 "들어오는 길" |
| `stack-structure/intent.md` | 115-118 | 막히는 점: API 클라이언트, 타입, 브라우저 도구, schemas | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)", `docs/wiki/architecture/nextjs-structure.md`의 첫 표, `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)" |
| `stack-structure/intent.md` | 119-120 | index.ts를 두지 않음 | `docs/adr/0040` |
| `stack-structure/intent.md` | 121-125 | 설치 화면 | `docs/wiki/architecture/new-project.md`의 "설정 화면" |
| `stack-structure/intent.md` | 126-128 | React + Vite | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)", `docs/adr/0040` |
| `stack-structure/intent.md` | 129-132 | 왜 | `docs/adr/0040` |
| `stack-structure/intent.md` | 133-138 | 범위 밖 | `docs/wiki/architecture/nextjs-structure.md`의 "아직 없는 것", "고칠 때" |
| `stack-structure/intent.md` | 139-144 | 용어 없음 | 옮기지 않음: 내용이 없음 |
| `stack-structure/intent.md` | 145-151 | 결정: 화면 전용에도, 설정에 적지 않음, server 문서, 스킬의 글 | `docs/wiki/architecture/nextjs-structure.md`의 첫 문단, `docs/wiki/architecture/nextjs-structure.md`의 "고칠 때", `docs/wiki/lessons/projects.md`의 "고칠 때" |
| `stack-structure/intent.md` | 152-157 | 다른 작업과의 차례, 보호 파일, PR 하나 | 옮기지 않음: 끝난 작업의 차례와 절차 |
| `stack-structure/intent.md` | 158-172 | AI가 정한 것 열둘 | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)", `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)", "보지 못하는 것 (검토에서 봄)", `docs/wiki/architecture/new-project.md`의 "한계와 확인하지 않은 것" |
| `stack-structure/intent.md` | 173-176 | 되돌리기 어려운 결정: 구조 | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)", `docs/adr/0040` |
| `stack-structure/intent.md` | 177-179 | 사람이 답한 것 | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)", `docs/wiki/architecture/nextjs-structure.md`의 "들어오는 길", "아직 없는 것" |
| `stack-structure/cross-review.md` | 1-22 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `stack-structure/cross-review.md` | 23-24 | server-only의 범위, 모르는 폴더 | `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)", `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `stack-structure/cross-review.md` | 25-28 | 옛 버전, 실패의 까닭, 그림 줄 수, use server | `docs/wiki/lessons/projects.md`의 "고칠 때", `docs/wiki/lessons/projects.md`의 "시험을 쓸 때", `docs/wiki/architecture/new-project.md`의 "설정 화면", `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)" |
| `stack-structure/cross-review.md` | 29-31 | 차례, 보호 파일, 예시의 자리 | 옮기지 않음: 그때 작업의 차례와 절차 |
| `stack-structure/cross-review.md` | 32-35 | 사람에게 물은 것 둘, 다른 길 | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)" |
| `stack-structure/cross-review.md` | 36-57 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `stack-structure/cross-review.md` | 58-61 | 코드 지적: 정상 import, 하위 폴더, js, 관례의 자리 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)", "고칠 때" |
| `stack-structure/cross-review.md` | 62-64 | 코드 지적: 실패 글, 예시, src/test | `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)", `docs/wiki/lessons/projects.md`의 "시험을 쓸 때", `docs/wiki/architecture/nextjs-structure.md`의 첫 표 |
| `stack-structure/cross-review.md` | 65-67 | 다시 읽기: JSON, scss, 시험 파일 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)" |
| `stack-structure/cross-review.md` | 68-70 | 새 검토자: 액션만이 아님, 목차, server/db | `docs/wiki/architecture/nextjs-structure.md`의 "들어오는 길", `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/adr/0059` |
| `actions-through-service/intent.md` | 1-6 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `actions-through-service/intent.md` | 7-24 | 한 장 요약과 결정표 | `docs/adr/0059`, `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)" |
| `actions-through-service/intent.md` | 25-30 | 바꾸는 파일 | `docs/wiki/architecture/nextjs-structure.md`의 "고칠 때" |
| `actions-through-service/intent.md` | 31-34 | 왜 | `docs/adr/0059`, `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `actions-through-service/intent.md` | 35-44 | 범위 밖 | `docs/wiki/architecture/nextjs-structure.md`의 "보지 못하는 것 (검토에서 봄)", "아직 없는 것" |
| `actions-through-service/intent.md` | 45-52 | 용어 없음, 결정 | 옮기지 않음: 결정표를 가리키기만 함 |
| `actions-through-service/intent.md` | 53-56 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "Next.js의 폴더와 검사 (T-150, T-152)" |
| `actions-through-service/intent.md` | 57-59 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 내용이 없음 |
| `actions-through-service/questions.md` | 1-6 | 무엇을 정하나 | `docs/adr/0059` |
| `actions-through-service/questions.md` | 7-11 | server/db를 누가 가져오나 | `docs/adr/0059` |
| `actions-through-service/questions.md` | 12-15 | 타입만 가져오기 | `docs/adr/0059`, `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)" |
| `actions-through-service/questions.md` | 16-19 | 액션이 가져올 수 있는 것 | `docs/adr/0059` |
| `actions-through-service/cross-review.md` | 1-15 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `actions-through-service/cross-review.md` | 16-36 | 두 검토자의 의견 | 옮기지 않음: 의견의 원문. 판단은 아래 표에 있음 |
| `actions-through-service/cross-review.md` | 37-42 | 판단의 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `actions-through-service/cross-review.md` | 43-46 | 실패 글, server/auth의 액션, 가져오기 형태, 예외 좁히기 | `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)", `docs/adr/0059` |
| `actions-through-service/cross-review.md` | 47-48 | 실패 글을 따라 하면 다시 실패함, 남는 길 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/nextjs-structure.md`의 "보지 못하는 것 (검토에서 봄)" |
| `actions-through-service/cross-review.md` | 49-52 | 자료 파일, 작업 줄, 승인 방법 | `docs/wiki/architecture/nextjs-structure.md`의 "막는 것 (`eslint.rules.js`)". 나머지는 그때의 절차 |
| `actions-through-service/cross-review.md` | 53-60 | 새로 본 대안: 액션만 막기 | `docs/adr/0059` |
| `adopt-root-package/intent.md` | 1-9 | 제목, 상태, 바뀐 기록 | `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)", `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `adopt-root-package/intent.md` | 10-18 | 한 장 요약 | `docs/wiki/architecture/adopt.md`의 첫 문단, `docs/wiki/architecture/adopt.md`의 "맨 위 `package.json`이 앱의 것일 때", "`scripts/` 잠금" |
| `adopt-root-package/intent.md` | 19-26 | 결정표 | `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)" |
| `adopt-root-package/intent.md` | 27-34 | ajv 없애기 | `docs/wiki/architecture/adopt.md`의 "설정 검사기 (`json-schema.mjs`)", `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)" |
| `adopt-root-package/intent.md` | 35-41 | 맨 위 package.json | `docs/wiki/architecture/adopt.md`의 "맨 위 `package.json`이 앱의 것일 때", "넣는 것과 건드리지 않는 것" |
| `adopt-root-package/intent.md` | 42-49 | scripts 잠금 범위 | `docs/wiki/architecture/adopt.md`의 "`scripts/` 잠금", `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)" |
| `adopt-root-package/intent.md` | 50-54 | AI가 정한 것: 표시 이름, 오류 문구 | `docs/wiki/architecture/adopt.md`의 "`scripts/` 잠금". 오류 문구는 시험이 보지 않음 |
| `adopt-root-package/intent.md` | 55 | 테스트 0개로 통과 | `docs/wiki/lessons/projects.md`의 "시험을 쓸 때" |
| `adopt-root-package/intent.md` | 56-57 | 보호 파일을 고치는 절차 | 옮기지 않음: 그때의 절차. 지금은 `AGENTS.md`의 Enforced Rules가 말함 |
| `adopt-root-package/intent.md` | 58-65 | 되돌리기 어려운 결정 둘 | `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)" |
| `adopt-root-package/intent.md` | 66-69 | 하지 않는 것 | `docs/wiki/architecture/adopt.md`의 "한계와 확인하지 않은 것". 검사 명령 제안과 업데이트는 뒤에 만들어짐 |
| `adopt-root-package/cross-review.md` | 1-20 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `adopt-root-package/cross-review.md` | 21-28 | 기획 지적: 바로 실행, 목록 하나, 연결한 앱만, 0개 통과 | `docs/wiki/architecture/adopt.md`의 "맨 위 `package.json`이 앱의 것일 때", "`scripts/` 잠금", `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)", `docs/wiki/lessons/projects.md`의 "시험을 쓸 때" |
| `adopt-root-package/cross-review.md` | 29-36 | 기획 지적: 바이트 비교, npm, CODEOWNERS | 옮기지 않음: 고친 뒤 끝났거나 ajv를 없애 사라진 지적 |
| `adopt-root-package/cross-review.md` | 37-45 | 새로 본 대안 둘 | `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)" |
| `adopt-root-package/cross-review.md` | 46-65 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `adopt-root-package/cross-review.md` | 66-70 | 코드 지적: 추적되지 않은 파일, 물려받은 키, 설치 스크립트 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/adopt.md`의 "`scripts/` 잠금", "설정 검사기 (`json-schema.mjs`)" |
| `adopt-root-package/cross-review.md` | 71-74 | 코드 지적: 안내, lock, AGENTS.md | `docs/wiki/architecture/adopt.md`의 "맨 위 `package.json`이 앱의 것일 때" |
| `adopt-root-package/cross-review.md` | 75-78 | 코드 지적: 테스트를 좁게 봄 | 옮기지 않음: 그때 테스트를 고치고 끝남. 테스트는 `scripts/test/`에 있음 |
| `adopt-root-package/cross-review.md` | 79 | 모든 프로젝트에서 바로 실행 | `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)" |
| `adopt-root-package/cross-review.md` | 80-89 | 새로 본 대안: 자기 폴더로 옮기기 | `docs/wiki/decisions/projects.md`의 "연결할 때 앱의 것을 건드리지 않기 (T-020, T-022)" |
| `adopt-followup/intent.md` | 1-8 | 제목, 상태, 바뀐 기록 | 옮기지 않음: 제목과 이력. 계기는 `docs/wiki/lessons/projects.md`의 "겪은 일", 막지 않는 것은 `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나" |
| `adopt-followup/intent.md` | 9-17 | 한 장 요약 | `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나", "비밀 값 검사 (`scripts/check-secrets`)", `docs/wiki/architecture/adopt.md`의 "넣는 것과 건드리지 않는 것" |
| `adopt-followup/intent.md` | 18-26 | 결정표 | `docs/wiki/decisions/projects.md`의 "`.env` 파일 (T-022, 2026-12-16)", `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나" |
| `adopt-followup/intent.md` | 27-30 | 하지 않는 것 | `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나". 이미 연결한 프로젝트를 고치는 일은 업데이트가 됨 |
| `adopt-followup/cross-review.md` | 1-7 | 이어받는 규칙이 약해짐 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/env-files.md`의 "비밀 값 검사 (`scripts/check-secrets`)" |
| `adopt-followup/cross-review.md` | 8-9 | Grep의 glob, .env.sample | `docs/wiki/architecture/env-files.md`의 첫 문단, `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나", `docs/wiki/decisions/projects.md`의 "`.env` 파일 (T-022, 2026-12-16)" |
| `adopt-followup/cross-review.md` | 10-17 | 경로 여럿, 상대 경로 | `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나", "비밀 값 검사 (`scripts/check-secrets`)" |
| `adopt-followup/cross-review.md` | 18-29 | 독립 검토의 지적 | `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나", "비밀 값 검사 (`scripts/check-secrets`)", `docs/wiki/lessons/projects.md`의 "고칠 때". 하나하나의 모양은 시험에 있음 |
| `adopt-followup/cross-review.md` | 30-42 | 재검토: glob, MCP, 표시 지우기, 잘못 막음, 남은 위험 | `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나", "한계", `docs/wiki/lessons/projects.md`의 "겪은 일". 남은 위험은 종류만 적음. 하나하나의 모양은 시험에 있음 |
| `adopt-followup/cross-review.md` | 43-53 | 재검토 2 | 옮기지 않음: 하나하나의 모양은 시험에 있음. 규칙은 `docs/wiki/architecture/env-files.md`의 "누가 무엇을 할 수 있나" |
| `ai-level/intent.md` | 1-5 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `ai-level/intent.md` | 6-19 | 한 장 요약과 결정표 | `docs/wiki/architecture/ai-level.md`의 첫 문단, `docs/adr/0054` |
| `ai-level/intent.md` | 20-32 | 단계와 값 | `docs/wiki/architecture/ai-level.md`의 "단계와 설정". 값의 표는 `docs/pmaster/configuration.ko.md`에 있음 |
| `ai-level/intent.md` | 33-41 | 명령과 Enter, 전후 값 | `docs/wiki/architecture/ai-level.md`의 "단계와 설정", "바꾼 설정을 커밋하기 (`offerCommit`)" |
| `ai-level/intent.md` | 42-48 | 커밋을 묻는 때 | `docs/wiki/architecture/ai-level.md`의 "바꾼 설정을 커밋하기 (`offerCommit`)" |
| `ai-level/intent.md` | 49-54 | 새 프로젝트와 연결 | `docs/wiki/architecture/ai-level.md`의 "새 프로젝트와 연결" |
| `ai-level/intent.md` | 55-60 | 사람만 | `docs/wiki/architecture/ai-level.md`의 "사람만". `/pmx-auto`가 꺼져 있을 때의 안내는 `docs/wiki/architecture/autonomous-start.md` |
| `ai-level/intent.md` | 61-64 | 왜 | `docs/adr/0054` |
| `ai-level/intent.md` | 65-70 | 범위 밖 | 옮기지 않음: 그때 작업의 범위. GitHub에 올리기는 `docs/wiki/architecture/github-setup.md` |
| `ai-level/intent.md` | 71-76 | 용어 aiLevel | `docs/wiki/architecture/ai-level.md`의 "새 프로젝트와 연결" |
| `ai-level/intent.md` | 77-80 | 결정 | 옮기지 않음: 결정표를 가리키기만 함 |
| `ai-level/intent.md` | 81-86 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "맡기는 단계 (T-145)", `docs/wiki/architecture/ai-level.md`의 "단계와 설정", `docs/adr/0054` |
| `ai-level/intent.md` | 87-89 | 되돌리기 어려운 결정 없음, needPR이 남음 | `docs/wiki/architecture/ai-level.md`의 "단계와 설정", `docs/adr/0054` |
| `ai-level/cross-review.md` | 1-13 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `ai-level/cross-review.md` | 14-45 | 두 검토자의 의견 | 옮기지 않음: 의견의 원문. 판단은 아래 표에 있음 |
| `ai-level/cross-review.md` | 46-51 | 판단의 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `ai-level/cross-review.md` | 52-55 | Enter와 끊김, 단계를 아는 법, 브랜치, 실패 뒤 | `docs/wiki/architecture/ai-level.md`의 "단계와 설정", "바꾼 설정을 커밋하기 (`offerCommit`)" |
| `ai-level/cross-review.md` | 56-59 | 함께 쓰면 거절할 칸, 보장의 한계, 대상 브랜치, 답 파일의 auto | `docs/wiki/architecture/ai-level.md`의 "새 프로젝트와 연결", "사람만", `docs/wiki/lessons/projects.md`의 "겪은 일" |
| `ai-level/cross-review.md` | 60-62 | 기능 브랜치, dev | `docs/wiki/architecture/ai-level.md`의 "바꾼 설정을 커밋하기 (`offerCommit`)", "단계와 설정", `docs/adr/0054` |
| `ai-level/cross-review.md` | 63-70 | 새로 본 대안: 설명만 바꾸기 | `docs/wiki/decisions/projects.md`의 "맡기는 단계 (T-145)" |
| `github-setup/intent.md` | 1-7 | 제목, 상태 | 옮기지 않음: 제목과 상태. 정한 사람은 `docs/wiki/decisions/projects.md`에 적음 |
| `github-setup/intent.md` | 8-27 | 한 장 요약과 결정표 | `docs/wiki/architecture/github-setup.md`의 첫 문단, `docs/wiki/decisions/projects.md`의 "GitHub에 올리기 (T-146)", `docs/adr/0056` |
| `github-setup/intent.md` | 28-38 | 상태마다 하는 일 | `docs/wiki/architecture/github-setup.md`의 그림, `docs/adr/0056`, `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝" |
| `github-setup/intent.md` | 39-41 | 시작 전, 질문, 비밀 값 검사 | `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝", "지킬 것" |
| `github-setup/intent.md` | 42 | push | `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝", `docs/wiki/architecture/github-setup.md`의 그림 |
| `github-setup/intent.md` | 43-51 | 규칙 | `docs/wiki/architecture/github-setup.md`의 "지킬 것" |
| `github-setup/intent.md` | 52-53 | 끝 | `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝" |
| `github-setup/intent.md` | 54-55 | 안내하는 곳 | `docs/wiki/architecture/new-project.md`의 "첫 커밋", `docs/wiki/architecture/adopt.md`의 "차례". 연결의 다음 단계는 `scripts/lib/install/adopt.mjs`가 보임 |
| `github-setup/intent.md` | 56-57 | guard가 막는 것 | `docs/wiki/architecture/github-setup.md`의 "지킬 것" |
| `github-setup/intent.md` | 58-59 | 중간에 끊기면 | `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝" |
| `github-setup/intent.md` | 60-65 | 한계 | `docs/wiki/architecture/github-setup.md`의 "한계" |
| `github-setup/intent.md` | 66-69 | 왜 | `docs/adr/0056` |
| `github-setup/intent.md` | 70-77 | 범위 밖 | `docs/wiki/architecture/github-setup.md`의 "지킬 것". 나머지는 그때 작업의 범위 |
| `github-setup/intent.md` | 78-85 | 용어 없음, 결정 | 옮기지 않음: 결정표를 가리키기만 함 |
| `github-setup/intent.md` | 86-93 | AI가 정한 것 | `docs/wiki/decisions/projects.md`의 "GitHub에 올리기 (T-146)", `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝", "지킬 것" |
| `github-setup/intent.md` | 94-96 | 되돌리기 어려운 결정: 올리기 전에 검사 | `docs/adr/0056`, `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝", `docs/wiki/lessons/projects.md`의 "고칠 때" |
| `github-setup/cross-review.md` | 1-15 | 검토의 자리 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `github-setup/cross-review.md` | 16-34 | Codex의 의견 | 옮기지 않음: 의견의 원문. 판단은 아래 표에 있음 |
| `github-setup/cross-review.md` | 35-40 | 판단의 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `github-setup/cross-review.md` | 41-44 | dev를 건너뜀, 커밋하는 env, 똑같은 규칙, 끊김 | `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/architecture/github-setup.md`의 "시작 전과 끝", "지킬 것", "한계", `docs/wiki/decisions/projects.md`의 "GitHub에 올리기 (T-146)" |
| `github-setup/cross-review.md` | 45-50 | 보장의 한계, 거절의 구분, 없는 ref, 남의 저장소, 함수의 거절, 이메일 | `docs/wiki/architecture/github-setup.md`의 "지킬 것", "한계", `docs/wiki/lessons/projects.md`의 "겪은 일", `docs/wiki/lessons/projects.md`의 "고칠 때", `docs/wiki/decisions/projects.md`의 "GitHub에 올리기 (T-146)" |
| `github-setup/cross-review.md` | 51-54 | 필수 검사, Enter, 기준, gh repo create | `docs/wiki/architecture/github-setup.md`의 "지킬 것", `docs/wiki/decisions/projects.md`의 "GitHub에 올리기 (T-146)", `docs/wiki/lessons/projects.md`의 "시험을 쓸 때" |
| `github-setup/cross-review.md` | 55-64 | 새로 본 대안 둘 | `docs/wiki/decisions/projects.md`의 "GitHub에 올리기 (T-146)" |
