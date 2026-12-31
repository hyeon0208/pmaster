# 옮긴 기록(wiki-plans-guides)

원본(`product/features/`의 20개 파일, 커밋 6eb4f2fb)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: Next.js 앱에서 읽는 지침(지금은 셋을 늘 모두, `docs/adr/0028`), 기획과 디자인 규칙의 폴더(새 프로젝트는 `web/`과 `design/`), Spring의 쓰기 서비스 규칙(지금은 `backend/AGENTS.md`가 아니라 스택 문서), `apply` 뒤에 여는 조건(승인 줄만이 아니라 이 작업이 적용한 기록이 있을 때), 검토자 수(지금 기본은 1명).
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)이 적힌 것은 원문이 거기에 있다. 원본이 말하는 주제 문서(`docs/topics/`)는 지금 위키의 페이지들이고, `docs/documents.md`는 `docs/pmaster/documents.md`다.
- 기획서가 아닌 파일: `stack-neutral-guidance/rule-map.md`는 시험이 읽어 남긴다. `design-canvas/mockup.html`, `expert-guides/drafts/`, `expert-guides/comparison/`은 원본과 함께 지운다. 커밋 6eb4f2fb에 있다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `design-canvas/intent.md` | 1-6 | 제목, 상태, 시안 파일 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)". 시안(`mockup.html`)은 만들어진 캔버스가 대신해 지움 |
| `design-canvas/intent.md` | 7-14 | 한 장 요약 | `docs/wiki/architecture/design-canvas.md`의 첫 문단, `docs/wiki/architecture/design-canvas.md`의 "한계". 기준은 `product/features/design-canvas/acceptance.json`에 남음 |
| `design-canvas/intent.md` | 15-17 | 무엇 | `docs/wiki/architecture/design-canvas.md`의 첫 문단 |
| `design-canvas/intent.md` | 18-20 | 왜 | `docs/adr/0051` |
| `design-canvas/intent.md` | 21-30 | 사람이 정한 것 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-canvas/intent.md` | 31-39 | 시안이 보여 주는 움직임 | `docs/wiki/architecture/design-canvas.md`의 "보는 법", "규칙" |
| `design-canvas/intent.md` | 40-45 | 지킬 것 | `docs/wiki/architecture/design-canvas.md`의 "파일", "검사 (`npm run check:docs`)", "한계", `docs/adr/0051` |
| `design-canvas/intent.md` | 46-50 | 범위 밖 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", "한계", `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-canvas/intent.md` | 51-59 | 용어 셋 | `docs/wiki/architecture/design-canvas.md`의 "파일" |
| `design-canvas/intent.md` | 60-71 | 파일의 모양 | `docs/wiki/architecture/design-canvas.md`의 "파일" |
| `design-canvas/intent.md` | 72-75 | iframe, postMessage, 자리 계산 | `docs/wiki/architecture/design-canvas.md`의 "규칙" |
| `design-canvas/intent.md` | 76-78 | 새 시안이 지금 화면이 되는 때 | `docs/adr/0052`, `docs/wiki/architecture/design-canvas.md`의 "흐름" |
| `design-canvas/intent.md` | 79-81 | 기능별 페이지 | `docs/adr/0051`, `docs/wiki/architecture/design-canvas.md`의 "한계" |
| `design-canvas/intent.md` | 82-89 | 고르지 않은 것 | `docs/adr/0051`, `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-canvas/intent.md` | 90-95 | 지키는 것: 바깥 요청, id, apply, 예시 자료 | `docs/wiki/architecture/design-canvas.md`의 "검사 (`npm run check:docs`)", "규칙" |
| `design-canvas/intent.md` | 96-98 | 흐름의 모양 | `docs/wiki/architecture/design-canvas.md`의 "규칙" |
| `design-canvas/intent.md` | 99-102 | 시험 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `design-canvas/intent.md` | 103-105 | AI가 정한 것: 작은 기능 | `docs/wiki/architecture/design-canvas.md`의 "규칙", `docs/adr/0052` |
| `design-canvas/intent.md` | 106 | AI가 정한 것: 보여 줄 앱 | `docs/wiki/architecture/design-canvas.md`의 "보는 법" |
| `design-canvas/intent.md` | 107-108 | AI가 정한 것: 승인 상태 | `docs/wiki/architecture/design-canvas.md`의 "규칙". 화면의 글은 `.claude/skills/design-sync/canvas/canvas.js`에 있음 |
| `design-canvas/intent.md` | 109-111 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
| `design-canvas/questions.md` | 1-4 | 머리말 | 옮기지 않음: 의견을 묻는 글의 머리말임 |
| `design-canvas/questions.md` | 5-9 | 1. 파일의 모양 | `docs/adr/0051` |
| `design-canvas/questions.md` | 10-14 | 2. 틀을 두는 곳 | `docs/adr/0051` |
| `design-canvas/questions.md` | 15-19 | 3. 지금 화면이 되는 방법 | `docs/adr/0052` |
| `design-canvas/questions.md` | 20-23 | 4. 검사의 자리와 범위 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)", `docs/wiki/architecture/design-canvas.md`의 "검사 (`npm run check:docs`)" |
| `design-canvas/questions.md` | 24-28 | 5. 기능별 페이지 | `docs/adr/0051`, `docs/wiki/architecture/design-canvas.md`의 "기능에 디자인이 있는지" |
| `design-canvas/questions.md` | 29-32 | 6. 작은 기능이 화면을 바꾸면 | `docs/adr/0052` |
| `design-canvas/cross-review.md` | 1-13 | 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/design-canvas/progress.md`에 있음 |
| `design-canvas/cross-review.md` | 14-17 | 의견의 머리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/design-canvas/progress.md`에 있음 |
| `design-canvas/cross-review.md` | 18 | 시안 파일이 없을 때 | `docs/wiki/architecture/design-canvas.md`의 "규칙" |
| `design-canvas/cross-review.md` | 19-20 | 화살표와 이력, 흐름의 모양 | `docs/wiki/architecture/design-canvas.md`의 "규칙" |
| `design-canvas/cross-review.md` | 21-22 | 승인 없는 작은 수정 | `docs/adr/0052` |
| `design-canvas/cross-review.md` | 23-27 | 새 출발: 화면 먼저 등록, 정적 흐름부터 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-canvas/cross-review.md` | 28-30 | Chrome만 확인, 메시지, 외부 요청 | `docs/wiki/architecture/design-canvas.md`의 "확인하지 않은 것", "규칙", "검사 (`npm run check:docs`)" |
| `design-canvas/cross-review.md` | 31-34 | apply의 실패와 승인 | `docs/wiki/architecture/design-canvas.md`의 "규칙" |
| `design-canvas/cross-review.md` | 35-40 | 판단 표의 머리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/design-canvas/progress.md`에 있음 |
| `design-canvas/cross-review.md` | 41-43 | apply, 화살표, 흐름의 모양 | `docs/wiki/architecture/design-canvas.md`의 "규칙" |
| `design-canvas/cross-review.md` | 44 | 승인 없이 고침을 표시 | `docs/wiki/architecture/design-canvas.md`의 "규칙", `docs/adr/0052` |
| `design-canvas/cross-review.md` | 45 | Chrome만 확인함 | `docs/wiki/architecture/design-canvas.md`의 "확인하지 않은 것" |
| `design-canvas/cross-review.md` | 46-49 | 메시지, 승인, CSP, 글 속의 태그 | `docs/wiki/architecture/design-canvas.md`의 "규칙", "검사 (`npm run check:docs`)" |
| `design-canvas/cross-review.md` | 50-51 | 무엇으로 시험하는지 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `design-canvas/cross-review.md` | 52-53 | 서비스 전체가 아님을 알림 | `docs/wiki/architecture/design-canvas.md`의 "한계" |
| `design-canvas/cross-review.md` | 54-62 | 새 출발의 선택 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-canvas-words/intent.md` | 1-5 | 제목, 상태, 종류 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `design-canvas-words/intent.md` | 6-12 | 한 장 요약 | `docs/wiki/architecture/design-canvas.md`의 첫 문단. 기준은 `product/features/design-canvas-words/acceptance.json`에 남음 |
| `design-canvas-words/intent.md` | 13-16 | 무엇이 잘못됐나 | 옮기지 않음: 바뀌기 전의 문구임. 지금 이름은 `docs/wiki/architecture/design-canvas.md`의 첫 문단에 있음 |
| `design-canvas-words/intent.md` | 17-22 | 고침: 문구를 바꾼 파일 | 옮기지 않음: 세 언어의 문구는 `scripts/lib/install/screen/text.mjs`에 있음 |
| `design-canvas-words/intent.md` | 23-26 | 범위 밖: 설정의 값, README의 스킬 문장, 주석, 지난 기록 | 옮기지 않음: 그대로 둔 것임. 값은 `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)"에 있음 |
| `design-canvas-words/intent.md` | 27-28 | 범위 밖: README의 그림 | `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `design-canvas-words/intent.md` | 29-33 | AI가 정한 것: 이름, 설명을 더하지 않음 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `design-canvas-words/intent.md` | 34-36 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
| `design-gate/intent.md` | 1-5 | 제목, 작업, 질문을 가리키는 줄 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/intent.md` | 6-13 | 한 장 요약 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드". 기준은 `product/features/design-gate/acceptance.json`에 남음 |
| `design-gate/intent.md` | 14-16 | 무엇 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/intent.md` | 17-19 | 왜 | `docs/adr/0053` |
| `design-gate/intent.md` | 20-24 | 사람이 정한 것 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)", `docs/adr/0053` |
| `design-gate/intent.md` | 25-30 | 범위 밖: 셸 명령, 증명, 공용 코드, 바깥 파일, 옛 페이지 | `docs/wiki/architecture/design-canvas.md`의 "한계" |
| `design-gate/intent.md` | 31-32 | 범위 밖: 앱 폴더의 스킬 | 옮기지 않음: 하지 않은 일이고 정해진 것이 없음 |
| `design-gate/intent.md` | 33-39 | 용어: 디자인 지문 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/intent.md` | 40-50 | 언제 막나 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", `docs/adr/0053` |
| `design-gate/intent.md` | 51 | 진행 중인 작업이 여럿 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/intent.md` | 52 | 모든 파일을 막는 대가 | `docs/adr/0053` |
| `design-gate/intent.md` | 53-54 | 단계와 hook이 같은 함수 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", `docs/wiki/architecture/status-and-resume.md` |
| `design-gate/intent.md` | 55-57 | 어디를 막나: 시험도, 디자인 폴더는 열림 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/intent.md` | 58-59 | 맨 위의 앱, 대소문자 | `docs/wiki/architecture/design-canvas.md`의 "한계", `docs/wiki/architecture/app-list.md`의 "규칙". 대소문자는 `scripts/lib/plan-gate.mjs`의 `real`에 적혀 있음 |
| `design-gate/intent.md` | 60-68 | 승인된 디자인이 바뀐 것 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", `docs/adr/0053` |
| `design-gate/intent.md` | 69-79 | 새 시안이 남지 않았을 때 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/intent.md` | 80-82 | 자율 작업 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", `docs/adr/0053` |
| `design-gate/intent.md` | 83-85 | 디자인 폴더의 스킬 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)", "확인하지 않은 것" |
| `design-gate/intent.md` | 86-92 | 고르지 않은 것 | `docs/adr/0053`, `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)". 적용 기록은 `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/intent.md` | 93-94 | 고르지 않은 것: 세션 시작의 목록 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/intent.md` | 95-97 | AI가 정한 것: 진행 중이던 작업 | `docs/adr/0053` |
| `design-gate/intent.md` | 98-99 | AI가 정한 것: 기능이 없는 작업, 생략 줄 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/intent.md` | 100-101 | AI가 정한 것: 자율 작업의 승인 | `docs/adr/0053` |
| `design-gate/intent.md` | 102-104 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
| `design-gate/questions.md` | 1-6 | 머리말과 그때의 모습 | 옮기지 않음: 의견을 묻는 글의 머리말이고 바뀌기 전의 모습임 |
| `design-gate/questions.md` | 7-11 | 1. 언제 막나 | `docs/adr/0053` |
| `design-gate/questions.md` | 12-15 | 2. 어디까지 막나 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/questions.md` | 16-20 | 3. 바뀐 것을 아는 방법 | `docs/adr/0053` |
| `design-gate/questions.md` | 21-24 | 4. 지문이 없는 승인 줄 | `docs/adr/0053` |
| `design-gate/questions.md` | 25-29 | 5. apply 뒤 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)". 추천(승인 줄만으로 엶)은 받지 않고, 이 작업이 적용한 것이 있을 때만 엶 |
| `design-gate/questions.md` | 30-32 | 6. 디자인 폴더의 스킬 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)", `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/cross-review.md` | 1-13 | 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/design-gate/progress.md`에 있음 |
| `design-gate/cross-review.md` | 14-17 | 의견의 머리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/design-gate/progress.md`에 있음 |
| `design-gate/cross-review.md` | 18-19 | 읽지 못하는 캔버스, 지운 시안 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/cross-review.md` | 20 | 지문의 범위 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/cross-review.md` | 21-22 | 작업이 여럿일 때 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/cross-review.md` | 23-29 | 일괄 차단, 자율 작업의 승인 | `docs/adr/0053` |
| `design-gate/cross-review.md` | 30-33 | 지연 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/cross-review.md` | 34-38 | 보안 의견의 요약 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드", "한계", `docs/adr/0053` |
| `design-gate/cross-review.md` | 39-44 | 판단 표의 머리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/design-gate/progress.md`에 있음 |
| `design-gate/cross-review.md` | 45-46 | 읽지 못하는 캔버스, 지문의 범위 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/cross-review.md` | 47 | 작업이 여럿일 때 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/cross-review.md` | 48 | hook의 시간 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/cross-review.md` | 49 | 자율 작업의 승인 | `docs/adr/0053` |
| `design-gate/cross-review.md` | 50 | 대소문자 | 옮기지 않음: 구현되었고 `scripts/lib/plan-gate.mjs`의 `real`에 적혀 있음 |
| `design-gate/cross-review.md` | 51 | key를 돌리는 때 | `docs/wiki/architecture/design-canvas.md`의 "디자인 승인과 화면 코드" |
| `design-gate/cross-review.md` | 52 | 정해진 말로만 받기 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/cross-review.md` | 53-54 | 기능이 없는 작업, 셸 명령, 설정 파일, 시험 | `docs/wiki/architecture/design-canvas.md`의 "한계", "확인하지 않은 것", `docs/wiki/decisions/design-and-guides.md`의 "디자인 캔버스와 승인 (T-205, T-206)" |
| `design-gate/cross-review.md` | 55-62 | 새 출발: 필요한 작업에만 막기 | `docs/adr/0053` |
| `no-design-question/intent.md` | 1-4 | 제목, 작은 기능인 까닭 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/intent.md` | 5-7 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)". 기준은 `product/features/no-design-question/acceptance.json`에 남음 |
| `no-design-question/intent.md` | 8-15 | 결정표 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/intent.md` | 16-18 | 아래 절을 가리키는 줄 | 옮기지 않음: 가리키기만 함 |
| `no-design-question/intent.md` | 19-24 | 마법사, /pmx-start, 답 파일, --adopt | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)" |
| `no-design-question/intent.md` | 25-26 | tape의 Enter | `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `no-design-question/intent.md` | 27-30 | 왜 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/intent.md` | 31-36 | 범위 밖 | `docs/wiki/lessons/design-and-guides.md`의 "고칠 때". 다른 질문은 건드리지 않음 |
| `no-design-question/intent.md` | 37-44 | 용어 없음, 결정 | 옮기지 않음: 비었거나 위 표를 가리킴 |
| `no-design-question/intent.md` | 45-49 | AI가 정한 것: 없음을 고를 수 없음, /pmx-start | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)", `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/intent.md` | 50-52 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
| `no-design-question/cross-review.md` | 1-20 | 기획 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/no-design-question/progress.md`에 있음 |
| `no-design-question/cross-review.md` | 21-22 | 켜지는 줄 모름, 끄는 방법 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)" |
| `no-design-question/cross-review.md` | 23 | tape의 Enter | `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `no-design-question/cross-review.md` | 24 | 답 전체를 견줌 | 옮기지 않음: 그 시험에 반영됨: `scripts/test/no-design-question.test.mjs` |
| `no-design-question/cross-review.md` | 25 | 화면이 없으면 none | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/cross-review.md` | 26-27 | gif를 다시 찍을지 | `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `no-design-question/cross-review.md` | 28-32 | 새 출발: 키 이름으로 건너뛰기 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/cross-review.md` | 33-54 | 코드 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/no-design-question/progress.md`에 있음 |
| `no-design-question/cross-review.md` | 55 | approved 줄이 전체 승인으로 읽힘 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", "고칠 때" |
| `no-design-question/cross-review.md` | 56 | 끄면 파일과 규칙이 남음 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)", `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/cross-review.md` | 57-59 | 요약에 보임, 안내의 자리 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)" |
| `no-design-question/cross-review.md` | 60-61 | 느슨한 단언, 테스트의 키 | 옮기지 않음: 시험을 고친 것임 |
| `no-design-question/cross-review.md` | 62 | 화면이 없어도 디자인 파일이 들어감 | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `no-design-question/cross-review.md` | 63 | README 그림 | `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `no-design-question/cross-review.md` | 64-66 | 받지 않은 지적 둘 | 옮기지 않음: README의 말은 이미 맞았고, 표를 견주는 시험은 요청 밖이라 하지 않음 |
| `no-design-question/cross-review.md` | 67-75 | 새 출발: note, 프론트엔드가 없으면 none | `docs/wiki/decisions/design-and-guides.md`의 "디자인 단계를 묻지 않기 (T-068, T-222)" |
| `expert-guides/intent.md` | 1-4 | 제목, 작업, 방향을 바꾼 것 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `expert-guides/intent.md` | 5-9 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guides.md`의 "전문가 지침". 기준은 `product/features/expert-guides/acceptance.json`에 남음 |
| `expert-guides/intent.md` | 10-18 | 결정표: 전문가, 형식, 언어, 두 층, 맞춤, 비교 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)", "서비스 맞춤 문장 (T-063)", `docs/wiki/architecture/guides.md`의 첫 표 |
| `expert-guides/intent.md` | 19-21 | 아래 절을 가리키는 줄 | 옮기지 않음: 가리키기만 함 |
| `expert-guides/intent.md` | 22-35 | 가이드 7개와 단계마다 읽는 표 | `docs/wiki/architecture/guides.md`의 "전문가 지침" |
| `expert-guides/intent.md` | 36-38 | 폴더의 AGENTS.md, 남긴 규칙 줄 | `docs/wiki/architecture/guides.md`의 "전문가 지침", `docs/wiki/lessons/design-and-guides.md`의 "겪은 일". 남긴 규칙은 그 폴더의 `AGENTS.md`에 있음 |
| `expert-guides/intent.md` | 39 | design-sync가 이미 있는 모습을 따름 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)", `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `expert-guides/intent.md` | 40 | Spring의 외부 호출 예외 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령", `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `expert-guides/intent.md` | 41 | 출처를 적는 곳 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `expert-guides/intent.md` | 42-43 | 설치, 연결, 업데이트로 전달과 그 한계 | `docs/wiki/architecture/guides.md`의 "전문가 지침", "한계" |
| `expert-guides/intent.md` | 44-48 | 왜: 관점이 몇 분야에만, 만든 뒤에만 있었음 | 옮기지 않음: 바뀌기 전의 모습. 일을 시작할 때 읽게 한 것은 `docs/wiki/architecture/guides.md`의 첫 문단에 있음 |
| `expert-guides/intent.md` | 49-50 | 비교 결과와 할 수 없는 말 | `docs/wiki/lessons/design-and-guides.md`의 "지침의 효과를 재 본 것 (2026-12-22)", `docs/wiki/architecture/guides.md`의 "한계" |
| `expert-guides/intent.md` | 51-54 | 범위 밖: 다음 작업들 | 옮기지 않음: T-063, T-064, T-065, T-066으로 모두 끝남. 앞의 둘은 `docs/wiki/architecture/guides.md`에 있음 |
| `expert-guides/intent.md` | 55-56 | 범위 밖: 리뷰 자리, gstack의 기능 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `expert-guides/intent.md` | 57-61 | 용어: 전문가 가이드 | `docs/wiki/architecture/guides.md`의 "전문가 지침" |
| `expert-guides/intent.md` | 62-65 | 결정: 위 표를 가리킴 | 옮기지 않음: 가리키기만 함 |
| `expert-guides/intent.md` | 66-73 | AI가 정한 것: 보안, 읽는 조건, 옛 관점, 모습, 위치, 크기 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)", `docs/wiki/lessons/design-and-guides.md`의 "겪은 일" |
| `expert-guides/intent.md` | 74-77 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
| `expert-guides/cross-review.md` | 1-20 | 첫 기획 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/expert-guides/progress.md`에 있음 |
| `expert-guides/cross-review.md` | 21-23 | Spring 트랜잭션 규칙과 충돌 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `expert-guides/cross-review.md` | 24-38 | 비교 방법, 기준 문서 3개에 대한 지적 | 옮기지 않음: 그 기획은 버림. 역할과 관점만 두기로 바뀌었고 비교는 통과 조건에서 빠짐(`docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)") |
| `expert-guides/cross-review.md` | 39-46 | 새 출발: 질문 10줄 | `docs/wiki/lessons/design-and-guides.md`의 "지침의 효과를 재 본 것 (2026-12-22)" |
| `expert-guides/cross-review.md` | 47-49 | 새 출발: 주제 고르기, 더 돌리기 | 옮기지 않음: 버린 기획의 비교 방법임. 비교는 통과 조건에서 빠짐(`docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)") |
| `expert-guides/cross-review.md` | 50-68 | 두 번째 기획 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/expert-guides/progress.md`에 있음 |
| `expert-guides/cross-review.md` | 69-72 | Next.js 틀 누락, 지우는 문단 속의 규칙 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", "고칠 때" |
| `expert-guides/cross-review.md` | 73 | Spring 예외의 내용 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `expert-guides/cross-review.md` | 74 | 읽는 위치를 보는 시험 | 옮기지 않음: 그 시험 이름의 기준은 `product/features/expert-guides/acceptance.json`에 있음 |
| `expert-guides/cross-review.md` | 75 | 업데이트가 바꾸지 않는 파일 | `docs/wiki/architecture/guides.md`의 "한계", `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `expert-guides/cross-review.md` | 76-79 | 작업 줄, 출처 줄, 옛 테스트, 충돌 조건 | 옮기지 않음: 그 기획의 글을 맞춘 것이고 모두 반영됨. 출처의 자리는 `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)"에 있음 |
| `expert-guides/cross-review.md` | 80-81 | 보안 가이드를 읽는 범위 | `docs/wiki/architecture/guides.md`의 "전문가 지침" |
| `expert-guides/cross-review.md` | 82-90 | 새 출발: 단계 스킬 안에 쓰기, 나중에 비교하기 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `expert-guides/cross-review.md` | 91-112 | 코드 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/expert-guides/progress.md`에 있음 |
| `expert-guides/cross-review.md` | 113-115 | Next.js 틀에서 규칙이 사라짐 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일" |
| `expert-guides/cross-review.md` | 116-118 | 문장, CHANGELOG, 주제 문서에서 빠진 것 | 옮기지 않음: 그 코드에서 모두 고침. 업데이트가 다루는 파일은 `docs/wiki/architecture/pmx-update.md`에 있음 |
| `expert-guides/cross-review.md` | 119 | 가이드가 보호 경로가 아님 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)", `docs/wiki/architecture/guides.md`의 "한계" |
| `expert-guides/cross-review.md` | 120 | 비교 결과의 로컬 경로 | 옮기지 않음: 비교 자료를 지움. 결과만 `docs/wiki/lessons/design-and-guides.md`에 있음 |
| `expert-guides/cross-review.md` | 121 | 이미 있는 모습의 우선순위 | `docs/wiki/architecture/design-canvas.md`의 "디자인 단계를 쓰나 (`design`)" |
| `expert-guides/cross-review.md` | 122-124 | 작업의 근거, 느린 테스트 | 옮기지 않음: 기록을 맞춘 것과 그때의 테스트 시간임 |
| `expert-guides/cross-review.md` | 125-131 | 새 출발: Spring 예외를 참고 문서에만 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령". 지금은 쓰기 서비스 규칙이 스택 문서에만 있고 `backend/AGENTS.md`에는 도구 이름 없는 말로 있음 |
| `expert-guides/cross-review.md` | 132 | 비교 자료 빼기 | 옮기지 않음: 비교 자료는 이 작업에서 모두 지움. 결과는 `docs/wiki/lessons/design-and-guides.md`에 있음 |
| `expert-guides/cross-review.md` | 133-134 | 안내를 스킬 한 곳에만 | `docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)" |
| `fitted-guides/intent.md` | 1-4 | 제목과 작업 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/intent.md` | 5-7 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)". 기준은 `product/features/fitted-guides/acceptance.json`에 남음 |
| `fitted-guides/intent.md` | 8-16 | 결정표: 내용, 언어, 위치, 언제, 보호 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/intent.md` | 17-20 | 아래 절을 가리키는 줄 | 옮기지 않음: 가리키기만 함 |
| `fitted-guides/intent.md` | 21-28 | pmx-fit이 하는 일 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)" |
| `fitted-guides/intent.md` | 29 | 부르는 곳과 거절, 나중에 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)" |
| `fitted-guides/intent.md` | 30 | 스킬과 폴더가 맞춤 파일을 가리킴 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)", `docs/wiki/architecture/guides.md`의 "전문가 지침" |
| `fitted-guides/intent.md` | 31 | 프로젝트의 것, 업데이트가 건드리지 않음 | `docs/wiki/architecture/guides.md`의 첫 표 |
| `fitted-guides/intent.md` | 32 | check:docs가 보는 것 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)" |
| `fitted-guides/intent.md` | 33-34 | 예시 프로젝트에서 한 번 실행 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `fitted-guides/intent.md` | 35-36 | 예시 문장 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)" |
| `fitted-guides/intent.md` | 37-42 | 왜, 재지 않음, 글로만 정해지는 한계 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)", "한계" |
| `fitted-guides/intent.md` | 43-48 | 범위 밖 | `docs/wiki/architecture/guides.md`의 "전문가 지침", "영어로만 쓰는 문서". 번역본은 T-071에서 없앰 |
| `fitted-guides/intent.md` | 49-52 | 용어: 맞춤 문장 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)" |
| `fitted-guides/intent.md` | 53-56 | 결정: 위 표를 가리킴 | 옮기지 않음: 가리키기만 함 |
| `fitted-guides/intent.md` | 57-60 | AI가 정한 것: 보호하지 않음, 600자 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/intent.md` | 61-62 | AI가 정한 것: 검토자 수 | 옮기지 않음: 그 작업의 검토자 수일 뿐임. 지금 기본은 `docs/adr/0022`에 있음 |
| `fitted-guides/intent.md` | 63-65 | 되돌리기 어려운 결정: 위치 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/cross-review.md` | 1-21 | 기획 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/fitted-guides/progress.md`에 있음 |
| `fitted-guides/cross-review.md` | 22-23 | 기획 잠금 때문에 쓸 수 없음, 업데이트 소유 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/cross-review.md` | 24 | 정책이 바뀌었을 때의 기준 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)" |
| `fitted-guides/cross-review.md` | 25 | 문구 검사의 한계 | `docs/wiki/architecture/guides.md`의 "한계" |
| `fitted-guides/cross-review.md` | 26-28 | 검사의 경계값, 쓰지 않을 내용, 보안 조건 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)", "서비스 맞춤 문장 (`pmx-fit`)", "전문가 지침" |
| `fitted-guides/cross-review.md` | 29-30 | 문서 표, 작업 전 실패 확인 | 옮기지 않음: 그 작업의 절차이고 끝남 |
| `fitted-guides/cross-review.md` | 31-34 | 위치, 보호, 거절한 뒤 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/cross-review.md` | 35-43 | 새 출발: 한 파일, 가장 아픈 실패 항목 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/cross-review.md` | 44-67 | 코드 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/fitted-guides/progress.md`에 있음 |
| `fitted-guides/cross-review.md` | 68 | 언어 검사의 오탐과 빈틈 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일" |
| `fitted-guides/cross-review.md` | 69 | 실제 실행 기록 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `fitted-guides/cross-review.md` | 70-72 | 나중에, 새로 필요한 전문가, 이전과 이후 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)", `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/cross-review.md` | 73 | 규칙을 뒤집지 못한다는 말 | `docs/wiki/architecture/guides.md`의 "전문가 지침", `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/cross-review.md` | 74-75 | 보이지 않는 글자, 링크, 폴더 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)" |
| `fitted-guides/cross-review.md` | 76 | 자율 작업과 충돌 | `docs/wiki/architecture/guides.md`의 "서비스 맞춤 문장 (`pmx-fit`)", "한계" |
| `fitted-guides/cross-review.md` | 77-78 | 설정 읽기, 전문가 목록을 한 곳에서 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)". 이름은 `docs/experts/`에서 읽음 |
| `fitted-guides/cross-review.md` | 79-80 | 표와 제목의 정규식, 내장 스킬 목록 | 옮기지 않음: 그 코드에서 고친 작은 것이고 시험이 지킴 |
| `fitted-guides/cross-review.md` | 81 | 뜻이 뒤집혀도 통과하는 테스트 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `fitted-guides/cross-review.md` | 82-83 | 기술 이름이 많은 문장, 폴더가 링크 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)" |
| `fitted-guides/cross-review.md` | 84 | 이어 붙인 이모지 | 옮기지 않음: 드물고 안전한 쪽의 오탐이라 고치지 않기로 함 |
| `fitted-guides/cross-review.md` | 85-86 | 불릿과 여러 문장, 600자 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `fitted-guides/cross-review.md` | 87-94 | 새 출발: 공통 가이드 끝에 한 줄씩 | `docs/wiki/decisions/design-and-guides.md`의 "서비스 맞춤 문장 (T-063)" |
| `ai-docs-english/intent.md` | 1-4 | 제목, 작은 기능인 까닭 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/intent.md` | 5-7 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guides.md`의 "영어로만 쓰는 문서". 기준은 `product/features/ai-docs-english/acceptance.json`에 남음 |
| `ai-docs-english/intent.md` | 8-14 | 결정표: 번역본, 규칙, 사람이 읽는 번역 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/intent.md` | 15 | ADR 0012의 확정 | 옮기지 않음: 다른 주제의 기록이고 `docs/adr/0012`의 Status에 있음 |
| `ai-docs-english/intent.md` | 16-21 | 번역본 37개를 지움 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/intent.md` | 22-25 | 규칙과 예외 | `docs/wiki/architecture/guides.md`의 "영어로만 쓰는 문서" |
| `ai-docs-english/intent.md` | 26-27 | pmaster와 연결된 프로젝트의 검사 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)", `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/intent.md` | 28-29 | 새 프로젝트, 고칠 글 | 옮기지 않음: 번역본이 없으므로 들어가지 않고, 글은 그 작업에서 고침 |
| `ai-docs-english/intent.md` | 30-31 | ADR 0012의 기록 | 옮기지 않음: 다른 주제의 기록이고 `docs/adr/0012`의 Status에 있음 |
| `ai-docs-english/intent.md` | 32-35 | 왜 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/intent.md` | 36-41 | 범위 밖: 다른 언어의 글, 자동 삭제, 옛 이름 | `docs/wiki/architecture/guides.md`의 "한계", `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/intent.md` | 42-49 | 용어 없음, 결정 | 옮기지 않음: 비었거나 위 표를 가리킴 |
| `ai-docs-english/intent.md` | 50-55 | AI가 정한 것 넷 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/intent.md` | 56-59 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
| `ai-docs-english/cross-review.md` | 1-20 | 기획 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/ai-docs-english/progress.md`에 있음 |
| `ai-docs-english/cross-review.md` | 21 | 사람에게 보일 글은 예외 | `docs/wiki/architecture/guides.md`의 "영어로만 쓰는 문서" |
| `ai-docs-english/cross-review.md` | 22 | 기존 테스트 둘 | 옮기지 않음: 그 작업에서 고침 |
| `ai-docs-english/cross-review.md` | 23-24 | docsLanguage 문서의 경계, 규칙의 시험 | `docs/wiki/architecture/guides.md`의 "영어로만 쓰는 문서" |
| `ai-docs-english/cross-review.md` | 25 | ADR 0012는 따로 커밋 | 옮기지 않음: 그 작업의 커밋 순서임 |
| `ai-docs-english/cross-review.md` | 26 | Languages: 줄이 깨진 링크로 남음 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)" |
| `ai-docs-english/cross-review.md` | 27-28 | 연결된 프로젝트의 자기 규칙 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/cross-review.md` | 29-34 | 새 출발: 테스트로만 막기 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/cross-review.md` | 35-58 | 코드 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/ai-docs-english/progress.md`에 있음 |
| `ai-docs-english/cross-review.md` | 59 | 이름이 차단을 지나감 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일" |
| `ai-docs-english/cross-review.md` | 60 | 날짜 줄이 없는 번역본 | 옮기지 않음: 시험에 넣은 경우 하나임 |
| `ai-docs-english/cross-review.md` | 61 | 패치의 증명 | `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `ai-docs-english/cross-review.md` | 62 | 규칙 표가 검사보다 강하게 말함 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)" |
| `ai-docs-english/cross-review.md` | 63 | 승인 줄이 넓게 읽힘 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", "고칠 때" |
| `ai-docs-english/cross-review.md` | 64 | 패치를 전달하는 법 | 옮기지 않음: 그때의 절차임. 지금 자율 작업은 자기 폴더에서 보호 파일을 고침 |
| `ai-docs-english/cross-review.md` | 65 | pmaster를 알아보는 법 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `ai-docs-english/cross-review.md` | 66-67 | 안내는 한 번, 깨진 링크 | `docs/wiki/architecture/guides.md`의 "검사 (`scripts/check-docs.mjs`)" |
| `ai-docs-english/cross-review.md` | 68-69 | ADR 0012의 확인 | 옮기지 않음: 다른 주제의 기록이고 `docs/adr/0012`에 있음 |
| `ai-docs-english/cross-review.md` | 70-78 | 새 출발: 견주지 않기, 전체를 막기 | `docs/wiki/decisions/design-and-guides.md`의 "영어로만 쓰는 문서 (T-071)" |
| `stack-neutral-guidance/intent.md` | 1-4 | 제목, 상위 기획의 자리 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/intent.md` | 5-7 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령". 기준은 `product/features/stack-neutral-guidance/acceptance.json`에 남음 |
| `stack-neutral-guidance/intent.md` | 8-17 | 결정표: 자리, 대조표, 명령, 모순 셋 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)", `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/intent.md` | 18-19 | 새 프로젝트에서 한 번 돌리기 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `stack-neutral-guidance/intent.md` | 20-22 | 아래 절을 가리키는 줄 | 옮기지 않음: 가리키기만 함 |
| `stack-neutral-guidance/intent.md` | 23-26 | backend/AGENTS.md와 Spring 문서로 나눔 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/intent.md` | 27 | Commands 절. 백엔드가 없으면 api:types가 없음 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령". 조건은 그 스택 문서의 `Commands` 절에 있음 |
| `stack-neutral-guidance/intent.md` | 28 | 명령을 찾지 못할 때, 검사 없음 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/intent.md` | 29-36 | 스킬 모순 셋 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령", `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/intent.md` | 37-40 | 왜 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/intent.md` | 41-46 | 이미 있는 프로젝트 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령", "한계", `docs/wiki/lessons/design-and-guides.md`의 "고칠 때" |
| `stack-neutral-guidance/intent.md` | 47-49 | 범위 밖: 상위 기획의 다른 번호 | 옮기지 않음: T-065와 T-066으로 끝났고, 전후 비교는 통과 조건에서 빠짐(`docs/wiki/decisions/design-and-guides.md`의 "전문가 지침 (T-062)") |
| `stack-neutral-guidance/intent.md` | 50 | 범위 밖: 다른 스킬의 예 | `docs/wiki/architecture/guides.md`의 "한계" |
| `stack-neutral-guidance/intent.md` | 51 | 범위 밖: frontend/AGENTS.md | `docs/wiki/architecture/guides.md`의 "한계" |
| `stack-neutral-guidance/intent.md` | 52-53 | 범위 밖: 새 백엔드 스택 | 옮기지 않음: 하지 않은 일이고 정해진 것이 없음 |
| `stack-neutral-guidance/intent.md` | 54-61 | 용어 없음, 결정 | 옮기지 않음: 비었거나 위 표를 가리킴 |
| `stack-neutral-guidance/intent.md` | 62-64 | AI가 정한 것: Commands | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/intent.md` | 65 | AI가 정한 것: 규칙 표도 Spring 문서로 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/intent.md` | 66 | AI가 정한 것: 폴더의 AGENTS.md | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/intent.md` | 67-68 | spring-exception의 시험 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령". 단계 글은 `product/features/expert-guides/acceptance.json`에 있음 |
| `stack-neutral-guidance/intent.md` | 69-71 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
| `stack-neutral-guidance/cross-review.md` | 1-21 | 기획 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/stack-neutral-guidance/progress.md`에 있음 |
| `stack-neutral-guidance/cross-review.md` | 22-23 | 대조표에 빠진 규칙 | 옮기지 않음: 그 표에 반영됨: `product/features/stack-neutral-guidance/rule-map.md` |
| `stack-neutral-guidance/cross-review.md` | 24-26 | 프론트 명령, pmx-adopt의 Commands | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/cross-review.md` | 27-28 | 안전 규칙, 계약과 타입 명령 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/cross-review.md` | 29 | 정규식이 pmx-plan도 잡음 | 옮기지 않음: 시험의 정규식 하나를 고친 것임 |
| `stack-neutral-guidance/cross-review.md` | 30-31 | 리팩터링 시점, 사람에게 묻고 끝날 때 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/cross-review.md` | 32 | 성공 기준의 넓이 | `docs/wiki/architecture/guides.md`의 "한계" |
| `stack-neutral-guidance/cross-review.md` | 33 | 상위 성공 기준 4번 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `stack-neutral-guidance/cross-review.md` | 34 | 명령을 찾는 순서 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/cross-review.md` | 35-36 | spring-exception의 단계 글 | 옮기지 않음: 사람이 틀린 파일 위치만 고치게 함. 지금 글은 `product/features/expert-guides/acceptance.json`에 있음 |
| `stack-neutral-guidance/cross-review.md` | 37-45 | 새 출발: 나중에 나누기, 스택마다 틀 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/cross-review.md` | 46-67 | 코드 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/stack-neutral-guidance/progress.md`에 있음 |
| `stack-neutral-guidance/cross-review.md` | 68-69 | 명령을 돌리는 폴더, verify가 모르는 스택 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/cross-review.md` | 70-71 | 문장 일부만 보는 시험 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", "시험을 쓸 때" |
| `stack-neutral-guidance/cross-review.md` | 72-73 | 명령의 용도, 설치된 문서 | 옮기지 않음: 시험을 좁힌 것이고 `scripts/test/stack-neutral-guidance.test.mjs`에 있음 |
| `stack-neutral-guidance/cross-review.md` | 74-75 | 외부 호출 규칙, 옮긴 규칙의 우선순위 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령". 우선순위는 `backend/AGENTS.md`의 Required Reading에 있음 |
| `stack-neutral-guidance/cross-review.md` | 76 | Next.js 명령의 폴더 | 옮기지 않음: 그 스택 문서의 `Commands` 절에 있고, 만들 때 바뀌는 것은 `docs/wiki/architecture/app-list.md`에 있음 |
| `stack-neutral-guidance/cross-review.md` | 77-78 | 리팩터링을 미룬 곳, 다시 묻지 않기 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령" |
| `stack-neutral-guidance/cross-review.md` | 79-80 | 프론트 명령의 자리, 관계없는 단언 | 옮기지 않음: 스킬의 글과 시험에 바로 반영됨 |
| `stack-neutral-guidance/cross-review.md` | 81 | 사실이 아닌 옛 문장 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일" |
| `stack-neutral-guidance/cross-review.md` | 82 | 승인 전에 구현됨 | `docs/wiki/architecture/design-canvas.md`의 "한계". 승인은 사람이 2026-12-23에 함 |
| `stack-neutral-guidance/cross-review.md` | 83-84 | spring-exception의 단계 글 | 옮기지 않음: 위와 같음. 사람이 위치만 고치게 함 |
| `stack-neutral-guidance/cross-review.md` | 85-91 | 새 출발: 대조표를 한 번의 기록으로 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/cross-review.md` | 92-93 | 새 출발: verify가 고른 검사를 보여 주기 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `stack-neutral-guidance/cross-review.md` | 94-96 | 다시 보기: 검사 없음의 기록, CI 로그, 돌리는 폴더 | `docs/wiki/architecture/guides.md`의 "스택의 규칙과 명령", "한계" |
| `stack-neutral-guidance/cross-review.md` | 97-101 | 사람이 정한 것 | `docs/wiki/decisions/design-and-guides.md`의 "스택의 규칙과 명령 (T-064)" |
| `writing-templates/intent.md` | 1-4 | 제목과 작업 | `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/intent.md` | 5-7 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/writing-templates.md`의 첫 문단. 기준은 `product/features/writing-templates/acceptance.json`에 남음 |
| `writing-templates/intent.md` | 8-16 | 결정표: 모양, 종류, 다른 프로젝트, 언어 | `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)", `docs/wiki/architecture/writing-templates.md`의 "틀" |
| `writing-templates/intent.md` | 17-19 | 아래 절을 가리키는 줄 | 옮기지 않음: 가리키기만 함 |
| `writing-templates/intent.md` | 20-22 | 원본의 자리 | `docs/wiki/architecture/writing-templates.md`의 "틀" |
| `writing-templates/intent.md` | 23 | 받는 프로젝트와 자기 템플릿 | `docs/wiki/architecture/writing-templates.md`의 "어느 프로젝트에 들어가나" |
| `writing-templates/intent.md` | 24-34 | land의 --body와 막는 글 | `docs/wiki/architecture/writing-templates.md`의 "PR 글 (`scripts/lib/pr-body.mjs`)" |
| `writing-templates/intent.md` | 35 | 자율 작업의 PR 글 | `docs/wiki/architecture/writing-templates.md`의 "PR 글 (`scripts/lib/pr-body.mjs`)", `docs/wiki/architecture/autonomous-report.md` |
| `writing-templates/intent.md` | 36-37 | AGENTS.md의 한 줄 | `docs/wiki/architecture/writing-templates.md`의 "틀" |
| `writing-templates/intent.md` | 38-41 | 왜 | `docs/wiki/architecture/writing-templates.md`의 첫 문단. 같은 영어 문구를 넣던 것은 바뀌기 전의 모습임 |
| `writing-templates/intent.md` | 42-47 | 범위 밖 | `docs/wiki/architecture/writing-templates.md`의 "한계" |
| `writing-templates/intent.md` | 48-55 | 용어 없음, 결정 | 옮기지 않음: 비었거나 위 표를 가리킴 |
| `writing-templates/intent.md` | 56-59 | AI가 정한 것: markdown, 자동 검사 칸 | `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/intent.md` | 60-61 | AI가 정한 것: 검토자 수 | 옮기지 않음: 그 작업의 검토자 수일 뿐임. 지금 기본은 `docs/adr/0022`에 있음 |
| `writing-templates/intent.md` | 62-64 | 되돌리기 어려운 결정: 관리 | `docs/adr/0017`, `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/cross-review.md` | 1-22 | 기획 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/writing-templates/progress.md`에 있음 |
| `writing-templates/cross-review.md` | 23-25 | land의 경로, 비밀값, 글의 자리 | `docs/wiki/architecture/writing-templates.md`의 "PR 글 (`scripts/lib/pr-body.mjs`)" |
| `writing-templates/cross-review.md` | 26 | 보안 작업의 기준 | `docs/wiki/architecture/autonomous-report.md`, `docs/wiki/architecture/writing-templates.md`의 "PR 글 (`scripts/lib/pr-body.mjs`)" |
| `writing-templates/cross-review.md` | 27 | 이미 열린 PR | `docs/wiki/architecture/writing-templates.md`의 "PR 글 (`scripts/lib/pr-body.mjs`)" |
| `writing-templates/cross-review.md` | 28 | 자동 검사 칸 | `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/cross-review.md` | 29 | 두 번째 업데이트에서 지워짐 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", `docs/wiki/architecture/writing-templates.md`의 "어느 프로젝트에 들어가나" |
| `writing-templates/cross-review.md` | 30-31 | 빈 글, 자기 템플릿의 검사 | `docs/wiki/architecture/writing-templates.md`의 "PR 글 (`scripts/lib/pr-body.mjs`)" |
| `writing-templates/cross-review.md` | 32 | 소유는 되돌리기 어려움 | `docs/adr/0017` |
| `writing-templates/cross-review.md` | 33 | 릴리즈의 자기 템플릿 기준 | `docs/wiki/architecture/writing-templates.md`의 "어느 프로젝트에 들어가나" |
| `writing-templates/cross-review.md` | 34-35 | 이름에 맞는 테스트 | 옮기지 않음: 그 작업의 기준 커밋에 관한 것임 |
| `writing-templates/cross-review.md` | 36-44 | 새 출발: 나누기, 템플릿 없이 한 줄 | `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/cross-review.md` | 45-65 | 코드 검토의 머리말과 자리 | 옮기지 않음: 검토 양식의 빈 줄, 머리말과 자리 표. 몇 명이 몇 개를 지적했는지는 `product/features/writing-templates/progress.md`에 있음 |
| `writing-templates/cross-review.md` | 66 | 열린 PR에 다시 land 못 함 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일" |
| `writing-templates/cross-review.md` | 67 | pmx-run 안내 | 옮기지 않음: 스킬의 글을 바로 고침 |
| `writing-templates/cross-review.md` | 68 | 표시 줄이 안내로 걸림 | `docs/wiki/architecture/writing-templates.md`의 "틀" |
| `writing-templates/cross-review.md` | 69-70 | 옛 릴리즈, 자기 템플릿을 기록하지 않음 | `docs/wiki/architecture/writing-templates.md`의 "어느 프로젝트에 들어가나" |
| `writing-templates/cross-review.md` | 71-72 | 빠진 문서와 규칙 표 | 옮기지 않음: 그 문서들에 바로 더함 |
| `writing-templates/cross-review.md` | 73 | 찾는 규칙이 두 곳 | `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/cross-review.md` | 74 | 언어마다 시험 | `docs/wiki/lessons/design-and-guides.md`의 "시험을 쓸 때" |
| `writing-templates/cross-review.md` | 75-77 | 공개 여부, 열린 PR, 폴더의 시험 | 옮기지 않음: 빠진 시험을 더한 것이고 `scripts/test/writing-templates.test.mjs`와 자율 작업의 시험에 있음 |
| `writing-templates/cross-review.md` | 78 | 정규식의 오탐 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일", `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/cross-review.md` | 79 | 초안 사본 | 옮기지 않음: 그 기능의 초안을 지운 것임 |
| `writing-templates/cross-review.md` | 80 | 자율 작업의 낡은 글 | `docs/wiki/architecture/autonomous-report.md` |
| `writing-templates/cross-review.md` | 81-82 | 읽기 오류, 링크로 다른 파일 | `docs/wiki/architecture/writing-templates.md`의 "PR 글 (`scripts/lib/pr-body.mjs`)" |
| `writing-templates/cross-review.md` | 83-84 | 폴더를 가리키는 링크 | 옮기지 않음: 드문 경우 하나이고 `scripts/lib/pr-body.mjs`의 `prTemplate`에 적혀 있음 |
| `writing-templates/cross-review.md` | 85-90 | 새 출발: 주석만 비교, 함수 하나 | `docs/wiki/decisions/design-and-guides.md`의 "글의 틀 (T-072)" |
| `writing-templates/cross-review.md` | 91 | 초안 삭제 | 옮기지 않음: 그 기능의 초안을 지운 것임 |
| `weaker-notes/intent.md` | 1-5 | 제목, 상태, 종류 | `docs/wiki/decisions/design-and-guides.md`의 "느슨해진 점 적기 (T-159, AI, 2026-12-27)" |
| `weaker-notes/intent.md` | 6-12 | 한 장 요약 | `docs/wiki/architecture/pmx-update-safety.md`의 "느슨해진 점을 적기". 기준은 `product/features/weaker-notes/acceptance.json`에 남음 |
| `weaker-notes/intent.md` | 13-18 | 무엇이 잘못됐나 | `docs/wiki/lessons/design-and-guides.md`의 "겪은 일" |
| `weaker-notes/intent.md` | 19-21 | 가짜 릴리스의 변경 기록 | `docs/wiki/architecture/pmx-update-safety.md`의 "느슨해진 점을 적기" |
| `weaker-notes/intent.md` | 22-26 | 적은 세 줄 | 옮기지 않음: `CHANGELOG.md`에 있고, 까닭은 `docs/adr/0033`에 있음 |
| `weaker-notes/intent.md` | 27-29 | Unreleased를 세는 것은 일부러 | `docs/wiki/architecture/pmx-update-safety.md`의 "느슨해진 점을 적기" |
| `weaker-notes/intent.md` | 30-31 | 다른 변경은 살피지 않음 | 옮기지 않음: 그 작업의 범위일 뿐임 |
| `weaker-notes/intent.md` | 32-34 | AI가 정한 것: 통째로 바꿈 | `docs/wiki/decisions/design-and-guides.md`의 "느슨해진 점 적기 (T-159, AI, 2026-12-27)" |
| `weaker-notes/intent.md` | 35-36 | AI가 정한 것: 실제 변경 기록으로 확인 | 옮기지 않음: 그 시험이 그렇게 함: `scripts/test/pmx-update-weaker.test.mjs` |
| `weaker-notes/intent.md` | 37-39 | 되돌리기 어려운 결정: 없음 | 옮기지 않음: 없다는 말뿐임 |
