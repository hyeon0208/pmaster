# 옮긴 기록(wiki-plans-update-status)

원본(`product/features/`의 18개 파일, 커밋 99839c5b)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 반영은 옆 worktree에서 하고 AI 세션에서는 거절함(원본은 [적용]을 누름), 같은 실패의 횟수는 실행에 적힌 값과 거슬러 센 값의 큰 쪽(원본은 거슬러 세기만), 문서 안내의 자리(지금은 `docs/pmaster/documents.md`), 문서 목차의 자리(지금은 `docs/wiki/index.md`), 진행 중 작업의 기록을 Stop hook도 씀, 프로젝트마다 디자인 폴더의 자리가 다름, 무시 목록의 블록은 표시 줄만 지우면 다음 업데이트가 다시 만듦(원본은 표시 줄을 지우면 끝이라고 함).
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)이 적힌 것은 원문이 거기에 있다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `pmx-update/intent.md` | 1-5 | 제목, 상태, 날짜 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `pmx-update/intent.md` | 6 | 사용자의 결정 여섯 | `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/intent.md` | 7-8 | 첫 요청과 초안 | 옮기지 않음: 그때의 요청. 무엇을 하는지는 `docs/wiki/architecture/pmx-update.md`의 첫 문단에 있음 |
| `pmx-update/intent.md` | 9-17 | 한 장 요약 | `docs/wiki/architecture/pmx-update.md`의 첫 문단, "파일 종류", `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/intent.md` | 18-23 | 설치 기록과 기록 없는 프로젝트 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", "반영할 때의 규칙", `docs/adr/0009` |
| `pmx-update/intent.md` | 24-35 | 파일 종류마다 가져오는 법 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류" |
| `pmx-update/intent.md` | 36-37 | 이름을 바꿔 넣은 파일의 비교 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류" |
| `pmx-update/intent.md` | 38-43 | 흐름, 고를 것, 새 브랜치, 되돌리기 | `docs/wiki/architecture/pmx-update.md`의 그림, "파일 종류", "반영할 때의 규칙" |
| `pmx-update/intent.md` | 44-47 | 안전장치 파일은 스크립트가 복사 | `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)", `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", `docs/adr/0011` |
| `pmx-update/intent.md` | 48-52 | 왜 | `docs/adr/0009`, `docs/wiki/architecture/pmx-update.md`의 첫 문단. 손으로 복사하던 때의 문제는 이 기능이 대신함 |
| `pmx-update/intent.md` | 53-57 | 범위 밖 | `docs/wiki/architecture/pmx-update.md`의 첫 문단 |
| `pmx-update/intent.md` | 58-66 | 성공 기준 | 옮기지 않음: 완료 기준은 `product/features/pmx-update/acceptance.json`에 남아 있음. 최신일 때와 verify 실패는 `docs/wiki/architecture/pmx-update.md`의 그림, "반영할 때의 규칙" |
| `pmx-update/intent.md` | 67-72 | AI가 정한 것 | `docs/adr/0009`, `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)", `docs/wiki/architecture/pmx-update.md`의 "파일 종류" |
| `pmx-update/intent.md` | 73-79 | 되돌리기 어려운 결정: 기록의 꼴 | `docs/adr/0009` |
| `pmx-update/intent.md` | 80-84 | 디자인 없음, 스택 | 옮기지 않음: 기획의 절차. 화면이 없는 기능임 |
| `pmx-update/options.md` | 1-6 | 질문의 맥락 | `docs/wiki/architecture/pmx-update.md`의 첫 문단, "파일 종류". 나머지는 그때의 상황 설명 |
| `pmx-update/options.md` | 7-10 | 업데이트 코드가 도는 곳 | `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)", `docs/wiki/architecture/pmx-update.md`의 첫 문단 |
| `pmx-update/options.md` | 11-15 | 적용을 사람이 하게 하는 법 | `docs/adr/0011`, `docs/wiki/lessons/update-and-records.md`의 "겪은 일" |
| `pmx-update/options.md` | 16-19 | 약해지는 변경 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/options.md` | 20-23 | 고친 파일의 기본값과 합치기 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/options.md` | 24-27 | 기록과 무시 목록 | `docs/adr/0009` |
| `pmx-update/options.md` | 28-31 | 세션 시작 알림 | `docs/wiki/architecture/pmx-update.md`의 "세션 시작 알림", `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/options.md` | 32-34 | 기록 없는 프로젝트 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/options.md` | 35-37 | 쓴 뒤의 일 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/options.md` | 38-39 | pmaster의 파일인 것과 아닌 것 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/wiki/decisions/update-and-records.md`의 "새 버전 가져오기 (T-018)" |
| `pmx-update/cross-review.md` | 1-21 | 검토의 자리와 빈 표 | 옮기지 않음: 적힌 지적이 없는 형식뿐임. 검토의 지적은 `product/features/pmx-update/progress.md`에 남아 있고 쓸모 있는 것은 `docs/wiki/lessons/update-and-records.md`에 있음 |
| `pmx-update-followups/intent.md` | 1-5 | 무엇을 누구에게, 기준의 수 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치". 기준은 `product/features/pmx-update-followups/acceptance.json`에 있음 |
| `pmx-update-followups/intent.md` | 6-17 | 결정표 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)", `docs/adr/0012`, `docs/adr/0013`, `docs/adr/0014` |
| `pmx-update-followups/intent.md` | 18-20 | 아래 절을 가리키는 줄 | 옮기지 않음: 아래 절의 요약. 그 절의 줄에 옮긴 곳이 있음 |
| `pmx-update-followups/intent.md` | 21-23 | 릴리스가 적는 약화 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", "느슨해진 점을 적기" |
| `pmx-update-followups/intent.md` | 24 | CI 워크플로의 비교 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", "한계", `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/intent.md` | 25 | 서명된 태그 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", `docs/adr/0012` |
| `pmx-update-followups/intent.md` | 26 | 무시 목록의 블록 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0013` |
| `pmx-update-followups/intent.md` | 27 | 옛 릴리스의 planner | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0014` |
| `pmx-update-followups/intent.md` | 28 | 옮긴 hook | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치" |
| `pmx-update-followups/intent.md` | 29 | 실제 verify를 도는 테스트 | `docs/wiki/architecture/pmx-update.md`의 "한계", `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/intent.md` | 30-31 | guard가 보는 것과 준비 worktree의 git | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치" |
| `pmx-update-followups/intent.md` | 32-34 | 왜 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)", `docs/adr/0013`, `docs/adr/0014` |
| `pmx-update-followups/intent.md` | 35-40 | 범위 밖 | `docs/wiki/architecture/pmx-update-safety.md`의 "한계", `docs/wiki/architecture/pmx-update.md`의 "한계", `docs/adr/0014`. 열쇠의 등록은 `docs/wiki/operations/release-signing.md` |
| `pmx-update-followups/intent.md` | 41-43 | 용어: 준비 worktree | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치" |
| `pmx-update-followups/intent.md` | 44-45 | 받아들인 검토 조건 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치" |
| `pmx-update-followups/intent.md` | 46 | 받아들이지 않은 조건 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/intent.md` | 47-48 | 계획 검토 뒤 바꾼 것 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)", `docs/adr/0014`. 열쇠의 등록은 끝남(`docs/adr/0012`) |
| `pmx-update-followups/intent.md` | 49-54 | AI가 정한 것 | `docs/adr/0012`, `docs/adr/0013`, `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치" |
| `pmx-update-followups/intent.md` | 55-59 | 되돌리기 어려운 결정 셋 | `docs/adr/0012`, `docs/adr/0014`, `docs/adr/0013` |
| `pmx-update-followups/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 지금 동작은 `docs/wiki/architecture/pmx-update-safety.md`에 있음 |
| `pmx-update-followups/questions.md` | 5-7 | 약화를 적는 곳 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/questions.md` | 8-10 | CI 비교의 범위 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)". 고른 것은 `questions-2.md`에서 바뀜 |
| `pmx-update-followups/questions.md` | 11-14 | 서명 정책 | `docs/adr/0012` |
| `pmx-update-followups/questions.md` | 15-18 | 무시 목록의 블록 | `docs/adr/0013` |
| `pmx-update-followups/questions.md` | 19-21 | 어느 커밋의 코드를 돌리나 | `docs/adr/0014` |
| `pmx-update-followups/questions.md` | 22-24 | 옮긴 hook의 조건 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/questions.md` | 25-27 | 실제 verify 테스트의 자리 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/questions.md` | 28-30 | guard가 막는 범위 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", "한계", `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/questions-2.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명 |
| `pmx-update-followups/questions-2.md` | 5 | 열쇠의 첫 시점 | `docs/adr/0012` |
| `pmx-update-followups/questions-2.md` | 6 | CI 비교 방식 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)", `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치" |
| `pmx-update-followups/questions-2.md` | 7 | 옛 planner를 부르는 모양 | `docs/adr/0014` |
| `pmx-update-followups/questions-2.md` | 8 | 준비 worktree의 git | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/questions-2.md` | 9 | 작업의 범위 | 옮기지 않음: 그때 작업을 나누는 법. 한 작업으로 끝남 |
| `pmx-update-followups/questions-2.md` | 10 | CHANGELOG 절이 없을 때 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/cross-review.md` | 1-20 | 검토의 자리와 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `pmx-update-followups/cross-review.md` | 21-22 | CI 비교의 틈, Unreleased의 줄 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", "느슨해진 점을 적기" |
| `pmx-update-followups/cross-review.md` | 23-24 | 블록의 자리, v1.0.0과 대체 경로 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0013`, `docs/adr/0014` |
| `pmx-update-followups/cross-review.md` | 25 | 서명을 확인할 수 없으면 거절 | `docs/wiki/architecture/pmx-update-safety.md`의 "안전장치", `docs/adr/0012` |
| `pmx-update-followups/cross-review.md` | 26 | 실제 verify의 조건 | `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `pmx-update-followups/cross-review.md` | 27 | guard의 거짓 경고 | `docs/wiki/decisions/update-and-records.md`의 "업데이트의 뒤따른 고침 (T-035, AI, 2026-12-18)" |
| `pmx-update-followups/cross-review.md` | 28 | 이름이 맞는 테스트가 없어도 통과 | `docs/wiki/lessons/update-and-records.md`의 "시험을 쓸 때" |
| `pmx-update-followups/cross-review.md` | 29-30 | 사람이 정할 것 다섯 | 옮기지 않음: 질문으로 넘긴 기록. 답은 `questions-2.md`의 줄에 있음 |
| `installed-json-alarm/intent.md` | 1-7 | 제목, 상태, 계기, 인터뷰 생략 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `installed-json-alarm/intent.md` | 8-11 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류". 기준은 `product/features/installed-json-alarm/acceptance.json`에 있음 |
| `installed-json-alarm/intent.md` | 12-22 | 결정표와 아래 절을 가리키는 줄 | `docs/adr/0029`, `docs/wiki/decisions/update-and-records.md`의 "설치 기록의 지문 (T-138, hyeonjun, 2026-12-24)" |
| `installed-json-alarm/intent.md` | 23-28 | 왜 걸리나 | `docs/adr/0029`, `docs/wiki/lessons/update-and-records.md`의 "겪은 일" |
| `installed-json-alarm/intent.md` | 29-36 | 막히던 곳 셋 | `docs/adr/0029`의 "맥락", `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `installed-json-alarm/intent.md` | 37-39 | v2.0.0부터 있던 문제 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류" |
| `installed-json-alarm/intent.md` | 40-45 | 머리말을 붙이고 읽을 때 뗌 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0029` |
| `installed-json-alarm/intent.md` | 46-54 | 방법 비교 | `docs/adr/0029` |
| `installed-json-alarm/intent.md` | 55-56 | 고르지 않은 두 방법 | `docs/adr/0029`, `docs/wiki/decisions/update-and-records.md`의 "설치 기록의 지문 (T-138, hyeonjun, 2026-12-24)" |
| `installed-json-alarm/intent.md` | 57-59 | 옛 꼴을 읽고 새 꼴을 씀 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0029` |
| `installed-json-alarm/intent.md` | 60 | 옛 코드가 새 꼴을 읽을 때 | `docs/adr/0029`의 "결과" |
| `installed-json-alarm/intent.md` | 61 | 64자 16진수를 모두 잡는 자기 규칙 | `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `installed-json-alarm/intent.md` | 62 | 이력에 남은 옛 기록, 되돌리기 | `docs/wiki/architecture/pmx-update.md`의 "한계", `docs/adr/0029` |
| `installed-json-alarm/intent.md` | 63 | 막힌 연결 PR과 예외를 적는 법 | `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `installed-json-alarm/intent.md` | 64-65 | 안내를 변경 기록에 적음 | 옮기지 않음: 그때 할 일이었고 `CHANGELOG.md`에 적음 |
| `installed-json-alarm/intent.md` | 66-68 | 범위 밖: 검사는 바꾸지 않음 | `docs/adr/0029` |
| `installed-json-alarm/intent.md` | 69 | 예외에 적을 값을 보여 주지 않음(아직 그대로) | `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `installed-json-alarm/intent.md` | 70-73 | 범위 밖: 프로젝트의 규칙 파일, 이력, 다른 작업 | `docs/wiki/architecture/pmx-update.md`의 "한계". 나머지는 그때 작업의 범위 |
| `installed-json-alarm/intent.md` | 74-77 | 용어 없음 | 옮기지 않음: 내용이 없음 |
| `installed-json-alarm/intent.md` | 78-81 | 테스트의 기대값과 가짜 비밀값 | `docs/wiki/lessons/update-and-records.md`의 "시험을 쓸 때" |
| `installed-json-alarm/intent.md` | 82-84 | 검사가 아니라 기록을 고침, 결정 기록의 자리 | `docs/adr/0029` |
| `installed-json-alarm/intent.md` | 85-91 | AI가 정한 것 | `docs/wiki/decisions/update-and-records.md`의 "설치 기록의 지문 (T-138, hyeonjun, 2026-12-24)" |
| `installed-json-alarm/intent.md` | 92-95 | 되돌리기 어려운 결정: 지문의 꼴 | `docs/adr/0029` |
| `installed-json-alarm/cross-review.md` | 1-20 | 검토의 자리와 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `installed-json-alarm/cross-review.md` | 21-22 | 완료 기준의 글 | 옮기지 않음: 완료 기준은 `product/features/installed-json-alarm/acceptance.json`에 남아 있음 |
| `installed-json-alarm/cross-review.md` | 23 | 예외를 적는 방법의 한계 | `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `installed-json-alarm/cross-review.md` | 24 | 날것으로 견주는 테스트 | `docs/wiki/lessons/update-and-records.md`의 "시험을 쓸 때" |
| `installed-json-alarm/cross-review.md` | 25 | 자기 규칙을 가진 프로젝트 | `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `installed-json-alarm/cross-review.md` | 26 | 완료 기준의 단계 | 옮기지 않음: 완료 기준은 `product/features/installed-json-alarm/acceptance.json`에 남아 있음 |
| `installed-json-alarm/cross-review.md` | 27-28 | 무작위 값과 gitleaks가 없을 때 | `docs/wiki/lessons/update-and-records.md`의 "시험을 쓸 때" |
| `installed-json-alarm/cross-review.md` | 29 | 막힌 사람이 볼 안내 | `docs/wiki/architecture/pmx-update.md`의 "한계" |
| `installed-json-alarm/cross-review.md` | 30 | 다음 릴리스를 이 작업 뒤로 | 옮기지 않음: 그때 릴리스의 차례. 이 작업이 먼저 들어감 |
| `installed-json-alarm/cross-review.md` | 31 | 지문의 꼴 | `docs/adr/0029` |
| `installed-json-alarm/cross-review.md` | 32-54 | 코드 검토의 자리와 형식 | 옮기지 않음: 검토의 자리와 형식. 받은 지적은 아래 줄에 있음 |
| `installed-json-alarm/cross-review.md` | 55-56 | 되돌리면 옛 꼴이 다시 들어감 | `docs/wiki/architecture/pmx-update.md`의 "한계", `docs/wiki/lessons/update-and-records.md`의 "겪은 일", `docs/adr/0029` |
| `records-cleanup/intent.md` | 1-6 | 제목, 상태, 선행 작업 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `records-cleanup/intent.md` | 7-8 | 사용자의 확인과 횟수 근거의 변경 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)", `docs/adr/0003`, `docs/adr/0004` |
| `records-cleanup/intent.md` | 9 | 승인 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `records-cleanup/intent.md` | 10 | 첫 요청과 사용자의 결정 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/intent.md` | 11-19 | 한 장 요약 | `docs/wiki/architecture/records.md`의 첫 문단, `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/intent.md` | 20-27 | 지우지 않는 기록 | `docs/wiki/architecture/records.md`의 첫 문단, `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/intent.md` | 28 | 검사 증거 | `docs/wiki/architecture/records.md`의 "검사 증거 (`verify/evidence.mjs`)" |
| `records-cleanup/intent.md` | 29 | 실수 기록 | `docs/wiki/architecture/records.md`의 "실수 기록 (`mistakes.mjs`)", `docs/adr/0004` |
| `records-cleanup/intent.md` | 30-31 | 없앤 상태 파일 둘 | `docs/adr/0003`, `docs/adr/0004`, `docs/wiki/architecture/docs-guard.md`의 "같은 파일이 하는 다른 일" |
| `records-cleanup/intent.md` | 32-33 | 그 밖의 상태와 잠금 | `docs/wiki/architecture/records.md`의 "함께 쓰는 파일 (`state-file.mjs`)" |
| `records-cleanup/intent.md` | 34-36 | 읽은 문서를 대화 기록에서 앎 | `docs/wiki/architecture/docs-guard.md`의 "읽었는지 아는 법" |
| `records-cleanup/intent.md` | 37-38 | 반복 횟수를 증거에서 셈 | `docs/wiki/architecture/records.md`의 "같은 실패 횟수의 근거", `docs/adr/0004` |
| `records-cleanup/intent.md` | 39-53 | 문서 가이드의 자리와 칸 | `docs/pmaster/documents.md`가 그 가이드임, `docs/wiki/architecture/records.md`의 첫 문단 |
| `records-cleanup/intent.md` | 54-55 | 가이드로 잇기와 빠진 문서 검사 | `docs/wiki/architecture/records.md`의 "문서 목록 검사 (`check-docs.mjs`)" |
| `records-cleanup/intent.md` | 56-60 | 범위 밖 | 옮기지 않음: 그때 작업의 범위. 자율 작업의 기록은 `docs/pmaster/documents.md`에 있음 |
| `records-cleanup/intent.md` | 61-68 | 성공 기준 | 옮기지 않음: 완료 기준은 `product/features/records-cleanup/acceptance.json`에 남아 있음 |
| `records-cleanup/intent.md` | 69-75 | AI가 정한 것 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/intent.md` | 76-82 | 되돌리기 어려운 결정 둘 | `docs/adr/0003`, `docs/adr/0004`, `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/intent.md` | 83-85 | 기록의 형식이 바뀌면 고침 | `docs/wiki/architecture/docs-guard.md`의 "막지 않는 때와 한계" |
| `records-cleanup/intent.md` | 86-92 | 디자인 없음, 스택 | 옮기지 않음: 기획의 절차. 화면이 없는 기능임 |
| `records-cleanup/plan.md` | 1-8 | 제목과 표의 머리 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `records-cleanup/plan.md` | 9 | 횟수의 근거와 증거 지키기 | `docs/adr/0004`, `docs/wiki/architecture/records.md`의 "검사 증거 (`verify/evidence.mjs`)", "같은 실패 횟수의 근거" |
| `records-cleanup/plan.md` | 10 | 대화 기록을 못 찾을 때 | `docs/wiki/architecture/docs-guard.md`의 "막지 않는 때와 한계", `docs/adr/0003` |
| `records-cleanup/plan.md` | 11 | 일부만 읽은 문서를 고칠 때 | `docs/wiki/architecture/docs-guard.md`의 "읽었는지 아는 법", `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/plan.md` | 12 | 실수 기록의 정리 | `docs/wiki/architecture/records.md`의 "실수 기록 (`mistakes.mjs`)", `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/plan.md` | 13 | 가이드에 빠진 것의 검사 | `docs/wiki/architecture/records.md`의 "문서 목록 검사 (`check-docs.mjs`)", `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/plan.md` | 14 | 새 프로젝트에 복사 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)". 지금 넣는 법은 `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `records-cleanup/plan.md` | 15-16 | 증거 폴더의 이름 | `docs/wiki/architecture/records.md`의 "검사 증거 (`verify/evidence.mjs`)", `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/plan.md` | 17-20 | 함께 쓰는 파일과 증거의 코드 | `docs/wiki/architecture/records.md`의 "함께 쓰는 파일 (`state-file.mjs`)", "검사 증거 (`verify/evidence.mjs`)" |
| `records-cleanup/plan.md` | 21-25 | 나머지 구현 순서 | 옮기지 않음: 그때 작업의 순서. 만들어진 동작은 `docs/wiki/architecture/records.md`와 `docs/wiki/architecture/docs-guard.md`에 있음 |
| `records-cleanup/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 지금 동작은 `docs/wiki/architecture/records.md`에 있음 |
| `records-cleanup/questions.md` | 5-12 | 횟수를 어디서 세나 | `docs/adr/0004` |
| `records-cleanup/questions.md` | 13-16 | 대화 기록으로 판단하는 세부 | `docs/wiki/architecture/docs-guard.md`의 "읽었는지 아는 법", `docs/adr/0003` |
| `records-cleanup/questions.md` | 17 | 기록을 읽지 못할 때 | `docs/wiki/architecture/docs-guard.md`의 "막지 않는 때와 한계", `docs/adr/0003` |
| `records-cleanup/questions.md` | 18-19 | 일부만 읽은 문서 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/questions.md` | 20-24 | 실수 기록의 정리 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/questions.md` | 25-29 | 가이드 검사 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)", `docs/wiki/architecture/records.md`의 "문서 목록 검사 (`check-docs.mjs`)" |
| `records-cleanup/questions.md` | 30-36 | 가이드를 새 프로젝트에도 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup/questions.md` | 37-42 | 증거 폴더의 이름 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리 (T-007)" |
| `records-cleanup-fixes/plan.md` | 1-8 | 제목과 표의 머리 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `records-cleanup-fixes/plan.md` | 9 | 대화 기록 지키기 | `docs/wiki/architecture/docs-guard.md`의 "대화 기록 지키기", "막지 않는 때와 한계", `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)" |
| `records-cleanup-fixes/plan.md` | 10 | 횟수를 이어 적기 | `docs/wiki/architecture/records.md`의 "같은 실패 횟수의 근거", `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)" |
| `records-cleanup-fixes/plan.md` | 11 | 큰 대화 기록 읽기 | `docs/wiki/architecture/docs-guard.md`의 "큰 대화 기록", `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)", `docs/wiki/lessons/update-and-records.md`의 "겪은 일" |
| `records-cleanup-fixes/plan.md` | 12 | 횟수 기록을 옮기는 설계 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)". 뒤에 하지 않기로 함 |
| `records-cleanup-fixes/plan.md` | 13 | 결정 기록의 상태 줄 | `docs/adr/0003`, `docs/adr/0004` |
| `records-cleanup-fixes/plan.md` | 14-20 | 구현 순서 | 옮기지 않음: 그때 작업의 순서. 만들어진 동작은 `docs/wiki/architecture/records.md`와 `docs/wiki/architecture/docs-guard.md`에 있음 |
| `records-cleanup-fixes/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 지금 동작은 위 두 페이지에 있음 |
| `records-cleanup-fixes/questions.md` | 5-11 | 대화 기록 지키기 | `docs/wiki/architecture/docs-guard.md`의 "대화 기록 지키기", "막지 않는 때와 한계", `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)", `docs/adr/0003` |
| `records-cleanup-fixes/questions.md` | 12-18 | 횟수를 이어 적기 | `docs/wiki/architecture/records.md`의 "같은 실패 횟수의 근거", `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)", `docs/adr/0004` |
| `records-cleanup-fixes/questions.md` | 19-26 | 큰 대화 기록 읽기 | `docs/wiki/architecture/docs-guard.md`의 "큰 대화 기록", `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)" |
| `records-cleanup-fixes/questions.md` | 27-33 | 횟수 기록을 옮기는 설계 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)" |
| `records-cleanup-fixes/questions.md` | 34-39 | 결정 기록의 상태 줄 | `docs/adr/0003`, `docs/adr/0004` |
| `resume-and-list/intent.md` | 1-4 | 제목, 상태, 날짜 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `resume-and-list/intent.md` | 5-6 | 결정 절을 더함 | `docs/wiki/decisions/update-and-records.md`의 "작업 목록과 이어 하기 (T-008)" |
| `resume-and-list/intent.md` | 7 | 명령 이름과 추천의 승인 | `docs/wiki/decisions/update-and-records.md`의 "작업 목록과 이어 하기 (T-008)" |
| `resume-and-list/intent.md` | 8 | 첫 요청 | 옮기지 않음: 그때의 요청. 무엇을 하는지는 `docs/wiki/architecture/status-and-resume.md`의 첫 문단에 있음 |
| `resume-and-list/intent.md` | 9-18 | 한 장 요약 | `docs/wiki/architecture/status-and-resume.md`의 첫 문단 |
| `resume-and-list/intent.md` | 19-41 | 작업 목록 명령 | `docs/wiki/architecture/status-and-resume.md`의 첫 문단, "보여 주는 것" |
| `resume-and-list/intent.md` | 42-55 | 단계 계산 | `docs/wiki/architecture/status-and-resume.md`의 "단계", `docs/adr/0006` |
| `resume-and-list/intent.md` | 56-59 | 새 세션의 요약 | `docs/wiki/architecture/status-and-resume.md`의 그림, "보여 주는 것", `docs/adr/0005` |
| `resume-and-list/intent.md` | 60-63 | 이어 하기, 커밋 안 한 파일, 브랜치 안내 | `docs/wiki/architecture/status-and-resume.md`의 "이어 하기" |
| `resume-and-list/intent.md` | 64-68 | 범위 밖 | `docs/wiki/architecture/status-and-resume.md`의 첫 문단 |
| `resume-and-list/intent.md` | 69-76 | 성공 기준 | 옮기지 않음: 완료 기준은 `product/features/resume-and-list/acceptance.json`에 남아 있음. 실제 창에서 확인하지 않은 것은 `docs/wiki/architecture/status-and-resume.md`의 "확인하지 않은 것" |
| `resume-and-list/intent.md` | 77-80 | 설정 파일을 바꿀 수 없던 사정 | `docs/adr/0005` |
| `resume-and-list/intent.md` | 81-84 | 모델 없이 답하기, 새 세션 요약 | `docs/adr/0005`, `docs/wiki/decisions/update-and-records.md`의 "작업 목록과 이어 하기 (T-008)" |
| `resume-and-list/intent.md` | 85 | 단계의 근거 | `docs/adr/0006` |
| `resume-and-list/intent.md` | 86 | 완료의 차례 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", `docs/wiki/decisions/update-and-records.md`의 "작업 목록과 이어 하기 (T-008)" |
| `resume-and-list/intent.md` | 87 | 이어서 해줘 | `docs/wiki/architecture/status-and-resume.md`의 "이어 하기", `docs/adr/0005` |
| `resume-and-list/intent.md` | 88 | 자율 작업 한 줄 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", `docs/wiki/decisions/update-and-records.md`의 "작업 목록과 이어 하기 (T-008)" |
| `resume-and-list/intent.md` | 89-95 | AI가 정한 것 | `docs/wiki/decisions/update-and-records.md`의 "작업 목록과 이어 하기 (T-008)", `docs/adr/0005` |
| `resume-and-list/intent.md` | 96-102 | 되돌리기 어려운 결정: 명령 이름 | `docs/wiki/decisions/update-and-records.md`의 "작업 목록과 이어 하기 (T-008)", `docs/adr/0005` |
| `resume-and-list/intent.md` | 103-109 | 디자인 없음, 스택 | 옮기지 않음: 기획의 절차. 화면이 없는 기능임 |
| `stage-records/intent.md` | 1-5 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것". 기준은 `product/features/stage-records/acceptance.json`에 있음 |
| `stage-records/intent.md` | 6-12 | 결정표: 만든 것과 하지 않은 것 둘 | `docs/adr/0008` |
| `stage-records/intent.md` | 13 | 횟수 기록의 자리 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)", `docs/adr/0008` |
| `stage-records/intent.md` | 14-16 | 아래 절을 가리키는 줄, 계획 검토 | `docs/adr/0008` |
| `stage-records/intent.md` | 17-24 | 기록을 쓰고, 쓰지 않고, 지우고, 찾는 규칙 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", `docs/adr/0008` |
| `stage-records/intent.md` | 25-29 | 왜 | `docs/adr/0008`의 "맥락" |
| `stage-records/intent.md` | 30-34 | 범위 밖: 하지 않은 설계, land | `docs/adr/0008`, `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)" |
| `stage-records/intent.md` | 35-36 | 다른 worktree에 체크아웃된 브랜치 | `docs/wiki/architecture/status-and-resume.md`의 "한계" |
| `stage-records/intent.md` | 37-40 | 용어: 진행 중 작업 기록 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것" |
| `stage-records/intent.md` | 41-45 | 결정 셋과 다시 볼 조건 | `docs/adr/0008` |
| `stage-records/intent.md` | 46-47 | 횟수 기록은 이번에 하지 않음 | `docs/adr/0008`, `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)" |
| `stage-records/intent.md` | 48-55 | AI가 정한 것 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", "한계", `docs/wiki/decisions/update-and-records.md`의 "진행 중 작업의 기록 (T-025, AI, 2026-12-17)", `docs/wiki/lessons/update-and-records.md`의 "겪은 일" |
| `stage-records/intent.md` | 56-58 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 내용이 없음 |
| `stage-records/questions.md` | 1-4 | 질문의 맥락 | `docs/adr/0008`의 "맥락" |
| `stage-records/questions.md` | 5-9 | 구조 기록만 읽기 | `docs/adr/0008`, `docs/adr/0006` |
| `stage-records/questions.md` | 10-16 | 진행 중 작업의 기록 | `docs/adr/0008` |
| `stage-records/questions.md` | 17-21 | 이어 하기 말 고르기 | `docs/adr/0008`, `docs/adr/0005` |
| `stage-records/questions.md` | 22-27 | 횟수 기록의 자리 | `docs/wiki/decisions/update-and-records.md`의 "기록 정리의 남은 지적 (T-013, AI, 2026-12-17)", `docs/adr/0008`, `docs/adr/0004` |
| `status-language/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 날짜). 정한 사람은 `docs/wiki/decisions/update-and-records.md`에 적음 |
| `status-language/intent.md` | 6-15 | 한 장 요약 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", "이어 하기" |
| `status-language/intent.md` | 16-21 | 설정이 없거나 모르는 값 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", `docs/wiki/decisions/update-and-records.md`의 "글의 언어 (T-015, AI, 2026-12-17)" |
| `status-language/intent.md` | 22 | 옮기는 글 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", `docs/wiki/decisions/update-and-records.md`의 "글의 언어 (T-015, AI, 2026-12-17)" |
| `status-language/intent.md` | 23 | 중국어의 이어 하기 말 | `docs/wiki/architecture/status-and-resume.md`의 "이어 하기", `docs/wiki/decisions/update-and-records.md`의 "글의 언어 (T-015, AI, 2026-12-17)" |
| `status-language/intent.md` | 24 | 끝 문장부호 | `docs/wiki/architecture/status-and-resume.md`의 "이어 하기" |
| `status-language/intent.md` | 25-26 | 글의 표, 칸 너비 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", `docs/wiki/decisions/update-and-records.md`의 "글의 언어 (T-015, AI, 2026-12-17)" |
| `status-language/intent.md` | 27-28 | 자율 작업 hook의 글은 따로 | 옮기지 않음: 뒤의 작업 T-028이 끝냄. 지금은 `docs/wiki/architecture/autonomous-report.md`에 있음 |
| `status-language/intent.md` | 29-32 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 내용이 없음 |
| `status-language/intent.md` | 33-35 | 하지 않는 것: 자율 작업의 글 | 옮기지 않음: 뒤의 작업 T-028이 끝냄 |
| `status-language/intent.md` | 36-37 | 하지 않는 것: 모델에게 주는 글, 말 고르기 | `docs/wiki/architecture/status-and-resume.md`의 "보여 주는 것", `docs/adr/0008` |
