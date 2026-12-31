# 옮긴 기록(wiki-plans-wiki)

원본(`product/features/`의 37개 파일, 커밋 51a81996)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 옮긴 주제 문서의 `paths`가 빠지면 검사가 실패함(T-139의 원본은 실패하지 않는다고 함), 모르는 종류는 영어가 아닌 낱말도 실패함, 종류는 기준 커밋의 줄도 함께 봄, dev에서 이미 끝난 작업은 보지 않음, `docs/topics/README.md`는 새 프로젝트에 넣지 않음(T-240).
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)이 적힌 것은 원문이 거기에 있다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `service-wiki/intent.md` | 1-5 | 제목, 승인한 사람과 날짜, 기능 폴더를 나누는 까닭 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)", `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)". 묻기의 기준은 `product/features/service-wiki/acceptance.json`에 있음 |
| `service-wiki/intent.md` | 6-7 | 무엇을 누구에게 | `docs/wiki/architecture/wiki-filing.md`의 첫 문단과 그림, `docs/wiki/architecture/service-wiki.md`의 첫 문단 |
| `service-wiki/intent.md` | 8-9 | 성공 기준 1: 묻기 | `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `service-wiki/intent.md` | 10 | 성공 기준 2: 목차 하나, 읽기 강제 | `docs/wiki/architecture/service-wiki.md`의 "목차", `docs/wiki/architecture/docs-guard.md`의 "읽어야 하는 문서" |
| `service-wiki/intent.md` | 11 | 성공 기준 3: 계획을 보이고 승인 뒤에 씀 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `service-wiki/intent.md` | 12 | 성공 기준 4: 대조한 뒤에만 지움 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `service-wiki/intent.md` | 13 | 성공 기준 5: 두 위키, 업데이트는 페이지를 바꾸지 않음 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0061` |
| `service-wiki/intent.md` | 14 | 성공 기준 6: 작업 끝의 기록 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", `docs/adr/0065` |
| `service-wiki/intent.md` | 15 | 성공 기준 7: 점검 | `docs/wiki/architecture/wiki-check.md`의 첫 문단 |
| `service-wiki/intent.md` | 16-29 | 결정표 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)" |
| `service-wiki/intent.md` | 30-32 | 아래 절을 가리키는 줄 | 옮기지 않음: 아래 절을 가리키는 줄. 그 절의 줄에 옮긴 곳이 있음 |
| `service-wiki/intent.md` | 33-46 | 폴더와 목차의 모양 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", "목차", `docs/wiki/README.md` |
| `service-wiki/intent.md` | 47-49 | 한 페이지에만 쓰기, 예정, 정한 쪽 | `docs/wiki/README.md`의 "Writing a page"에 이미 있음. `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `service-wiki/intent.md` | 50-51 | 서비스에 가는 페이지의 링크 | `docs/adr/0061`의 "결과"에 이미 있음 |
| `service-wiki/intent.md` | 52-62 | 흐름 그림 | `docs/wiki/architecture/wiki-filing.md`의 그림 |
| `service-wiki/intent.md` | 63-75 | 작업 순서 | 옮기지 않음: 그때의 작업 순서이고 모두 끝남(`TASKS.md`의 T-134~T-143). 옮기는 차례에서 배운 것은 `docs/wiki/lessons/service-wiki.md`의 "옮길 때" |
| `service-wiki/intent.md` | 76-80 | 왜 | `docs/wiki/decisions/service-wiki.md`의 첫 문단들 |
| `service-wiki/intent.md` | 81-86 | 범위 밖 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)" 표와 그 아래 "하지 않기로 한 것" |
| `service-wiki/intent.md` | 87-93 | 용어 셋 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리"(위키 페이지, 원본), `docs/wiki/architecture/wiki-check.md`의 "낡았을 수 있는 페이지" |
| `service-wiki/intent.md` | 94-96 | 지우는 것 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 주제 문서와 기능 목록은 이미 옮겨짐: `docs/wiki/features/built-features.md`, `docs/wiki/architecture/claude-code-behavior.md` |
| `service-wiki/intent.md` | 97 | 남기는 것, 끝날 때까지 남기는 기획서 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 남은 셋은 `TASKS.md`의 T-265에 있음 |
| `service-wiki/intent.md` | 98-99 | 순서와 읽기 강제가 먼저라는 조건 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 읽기 강제는 이미 위키를 읽음(`docs/wiki/architecture/docs-guard.md`) |
| `service-wiki/intent.md` | 100 | 같은 문서를 고치는 작업 뒤에 옮기기 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기", `docs/wiki/lessons/service-wiki.md`의 "겪은 일". 작업 번호의 차례는 그때의 순서임 |
| `service-wiki/intent.md` | 101 | 열린 작업의 files 고치기 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `service-wiki/intent.md` | 102 | 공개 저장소의 보안 지적 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `service-wiki/intent.md` | 103-104 | 연결한 프로젝트에서는 승인한 것만 지움 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `service-wiki/intent.md` | 105-106 | 새 서비스와 이미 있는 서비스의 첫 페이지 | `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `service-wiki/intent.md` | 107 | 사용법의 자리, 고친 파일 | `docs/adr/0061`, `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `service-wiki/intent.md` | 108 | 묻는 순서 | `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `service-wiki/intent.md` | 109-110 | 다른 작업과 겹치는 스킬 | 옮기지 않음: 그때의 작업 사이의 겹침이고 끝남. `product/features/wiki-in-services/progress.md`에 기록이 있음 |
| `service-wiki/intent.md` | 111-114 | 정책의 따로 승인, 공개, 문서 속 지시 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `service-wiki/intent.md` | 115-116 | 볼 작업 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나" |
| `service-wiki/intent.md` | 117-118 | 작업 종류, 먼저 시작한 작업 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", "한계" |
| `service-wiki/intent.md` | 119 | 기록의 모양과 자리, 줄의 이름 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `service-wiki/intent.md` | 120 | 자율 작업의 리더가 돌리는 명령 | `docs/wiki/architecture/task-end-record.md`의 "따로 돌리기" |
| `service-wiki/intent.md` | 121 | 목차가 겹칠 때, files에 적기 | `docs/wiki/architecture/service-wiki.md`의 "목차". files에 문서까지 적는 것은 `.claude/skills/pmx-plan/SKILL.md`에 이미 있음 |
| `service-wiki/intent.md` | 122-123 | 자기 문서를 쓰는 프로젝트 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나" |
| `service-wiki/intent.md` | 124-128 | 묻기의 규칙 | `docs/wiki/architecture/wiki-filing.md`의 "묻기". 기준을 명령과 사람으로 나눈 것은 `product/features/service-wiki/acceptance.json`에 남아 있음 |
| `service-wiki/intent.md` | 129-131 | AI가 정한 것: 낡은 페이지는 알리기만 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `service-wiki/intent.md` | 132 | AI가 정한 것: 100줄 안팎 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/wiki/README.md` |
| `service-wiki/intent.md` | 133 | AI가 정한 것: 구조 정리 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `service-wiki/intent.md` | 134 | AI가 정한 것: 한 줄 설명의 언어 | `docs/adr/0030`, `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `service-wiki/intent.md` | 135 | AI가 정한 것: 결정 기록의 경로만 고침 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `service-wiki/intent.md` | 136 | AI가 정한 것: 작업마다 기능 폴더 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `service-wiki/intent.md` | 137-140 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `service-wiki/intent.md` | 141-143 | 변경 이력: 진행 상태와 하나하나 적지 않기 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)", `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/wiki/architecture/service-wiki.md`의 "목차" |
| `service-wiki/intent.md` | 144-145 | 변경 이력: 늘 위키부터, 전용 에이전트 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)", `docs/wiki/decisions/service-wiki.md`의 "묻기 (T-134)", `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `service-wiki/intent.md` | 146 | 변경 이력: 카파시 방식으로 바꿈 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)" |
| `service-wiki/intent.md` | 147 | 변경 이력: 문서 언어를 좁혀 읽음, paths 대조 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/wiki/architecture/service-wiki.md`의 "주제 문서를 옮길 때"(지금은 빠지면 검사가 실패함) |
| `service-wiki/intent.md` | 148 | 변경 이력: 늘 빼는 것, 이미 올린 원본 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0031` |
| `service-wiki/intent.md` | 149 | 변경 이력: 사용법의 언어, 첫 페이지 | `docs/adr/0061`, `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `service-wiki/intent.md` | 150 | 변경 이력: other, 주제 문서, 모르는 낱말 | `docs/adr/0065` |
| `service-wiki/intent.md` | 151-152 | 변경 이력: 끊어진 링크, 견준 줄 | `docs/adr/0066`, `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `service-wiki/cross-review.md` | 1-11 | 기획 검토(2026-12-24)의 지적과 물은 것 | `docs/wiki/decisions/service-wiki.md`의 "묻기 (T-134)". 고친 지적의 결과는 `docs/wiki/architecture/task-end-record.md`, `docs/wiki/architecture/service-wiki.md`의 "목차", `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `service-wiki/cross-review.md` | 12-19 | 코드 검토의 머리와 찾기 도구 | `docs/wiki/architecture/wiki-filing.md`의 "묻기", `docs/wiki/lessons/service-wiki.md`의 "겪은 일" |
| `service-wiki/cross-review.md` | 20 | 업데이트가 만든 목차 | `docs/wiki/lessons/service-wiki.md`의 "겪은 일", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `service-wiki/cross-review.md` | 21 | 무시하는 파일을 셈 | `docs/wiki/architecture/service-wiki.md`의 "목차", `docs/wiki/lessons/service-wiki.md`의 "겪은 일" |
| `service-wiki/cross-review.md` | 22 | 낡은 목차의 오류 문구 | `docs/wiki/architecture/service-wiki.md`의 "문서 검사가 보는 것" |
| `service-wiki/cross-review.md` | 23 | 문서의 설명 | 옮기지 않음: 그때 고친 문서의 목록. 이미 고침: 지금 설명은 `docs/wiki/architecture/pmx-update.md`에 있음 |
| `service-wiki/cross-review.md` | 24-25 | 에이전트를 바로 부를 때, 쓰기 도구 | `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `service-wiki/cross-review.md` | 26-27 | 그대로 둔 것: 첫 충돌, 화면 폴더 | `docs/wiki/decisions/service-wiki.md`의 "묻기 (T-134)". 디자인 폴더의 자리는 지금 앱 목록에서 정함: `docs/wiki/architecture/app-list.md` |
| `service-wiki/cross-review.md` | 28-29 | 그대로 둔 것: 더하지 않은 첫 기획 | `docs/wiki/architecture/service-wiki.md`의 "목차", "한계" |
| `service-wiki/cross-review.md` | 30-37 | 다시 짠 기획의 검토: 목차 자리와 다른 자리의 표 | `docs/wiki/architecture/service-wiki.md`의 "목차", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `service-wiki/cross-review.md` | 38-39 | 남길 기획서, progress.md | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기", `docs/wiki/lessons/service-wiki.md`의 "옮길 때" |
| `service-wiki/cross-review.md` | 40-43 | files에 적힌 문서, 빠진 파일, 다른 작업의 순서 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 나머지는 그때의 작업 목록이고 끝남 |
| `service-wiki/cross-review.md` | 44 | 견본의 틀린 설명 | 옮기지 않음: 이미 고침: 견본은 지웠고 지금 설명은 `docs/wiki/architecture/autonomous-runner.md`에 있음 |
| `service-wiki/cross-review.md` | 45-46 | 한 줄 설명의 언어 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/adr/0030` |
| `wiki-frame/intent.md` | 1-4 | 제목과 큰 그림의 자리 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-frame/intent.md` | 5-6 | 무엇을 누구에게 | `docs/wiki/architecture/service-wiki.md`의 첫 문단 |
| `wiki-frame/intent.md` | 7-8 | 기준 1: 목차 하나 | `docs/wiki/architecture/service-wiki.md`의 "목차" |
| `wiki-frame/intent.md` | 9 | 기준 2: 옛 목차 | `docs/wiki/architecture/service-wiki.md`의 "목차" |
| `wiki-frame/intent.md` | 10 | 기준 3: 규칙에 어긋난 페이지 | `docs/wiki/architecture/service-wiki.md`의 "문서 검사가 보는 것" |
| `wiki-frame/intent.md` | 11 | 기준 4: 읽기 강제 | `docs/wiki/architecture/docs-guard.md`의 "읽어야 하는 문서" |
| `wiki-frame/intent.md` | 12 | 기준 5: 묻는 순서와 고치는 곳 | `docs/wiki/architecture/wiki-filing.md`의 "묻기". 고치는 곳은 `.claude/skills/pmx-run/SKILL.md`에 이미 있음 |
| `wiki-frame/intent.md` | 13-14 | 기준 6, 7: 새 프로젝트와 업데이트 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", "반영할 때의 규칙", `docs/adr/0030` |
| `wiki-frame/intent.md` | 15-24 | 결정표와 아래 절을 가리키는 줄 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)", `docs/wiki/architecture/service-wiki.md`의 "문서의 자리" |
| `wiki-frame/intent.md` | 25-27 | 목차와 옛 목차 | `docs/wiki/architecture/service-wiki.md`의 "목차" |
| `wiki-frame/intent.md` | 28 | 페이지 규칙 | `docs/wiki/README.md`, `docs/wiki/architecture/service-wiki.md`의 "문서 검사가 보는 것" |
| `wiki-frame/intent.md` | 29-31 | 읽기 강제, 묻는 순서, 설치 | `docs/wiki/architecture/docs-guard.md`의 "읽어야 하는 문서", `docs/wiki/architecture/wiki-filing.md`의 "묻기", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-frame/intent.md` | 32-42 | 그림 | `docs/wiki/architecture/service-wiki.md`의 그림 |
| `wiki-frame/intent.md` | 43-46 | 왜 | `docs/adr/0030`의 "맥락" |
| `wiki-frame/intent.md` | 47-50 | 범위 밖 | 옮기지 않음: 다른 작업으로 나눈 목록이고 그 작업은 모두 끝남(`TASKS.md`의 T-135~T-143) |
| `wiki-frame/intent.md` | 51-55 | 용어 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리" |
| `wiki-frame/intent.md` | 56-57 | 목차를 옮기는 한 곳 | `docs/wiki/architecture/service-wiki.md`의 "목차" |
| `wiki-frame/intent.md` | 58 | 표시 넷 가운데 하나 | `docs/wiki/architecture/service-wiki.md`의 "켜는 표시" |
| `wiki-frame/intent.md` | 59-60 | 직접 만든 목차와 위키 | `docs/wiki/architecture/service-wiki.md`의 "목차", "켜는 표시" |
| `wiki-frame/intent.md` | 61 | 자기 문서를 쓰는 프로젝트의 AGENTS.md | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `wiki-frame/intent.md` | 62 | 옛 목차 도구를 남긴 프로젝트 | `docs/wiki/architecture/docs-guard.md`의 "같은 파일이 하는 다른 일", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-frame/intent.md` | 63 | 프로젝트로 가는 파일 | `docs/adr/0030` |
| `wiki-frame/intent.md` | 64 | 첫 커밋의 시험 | `docs/wiki/lessons/service-wiki.md`의 "시험과 완료 기준을 쓸 때" |
| `wiki-frame/intent.md` | 65-66 | 정책은 PRODUCT.md | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", `docs/wiki/README.md` |
| `wiki-frame/intent.md` | 67-68 | Q1 한 줄 설명의 언어 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/adr/0030` |
| `wiki-frame/intent.md` | 69 | Q2 세션 시작 목록 | `docs/wiki/architecture/docs-guard.md`의 "같은 파일이 하는 다른 일", `docs/adr/0030` |
| `wiki-frame/intent.md` | 70 | Q3 규칙의 자리 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-frame/intent.md` | 71 | Q4 사람이 만든 위키 폴더 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/adr/0030`, `docs/wiki/architecture/adopt.md`의 "넣는 것과 건드리지 않는 것" |
| `wiki-frame/intent.md` | 72-73 | Q5 paths | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", `docs/adr/0030` |
| `wiki-frame/intent.md` | 74-76 | AI가 정한 것: 빈 종류 폴더 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-frame/intent.md` | 77 | AI가 정한 것: overview.md | 옮기지 않음: 그때의 작업 범위. 지금은 `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지"가 언제 쓰는지 정함 |
| `wiki-frame/intent.md` | 78-79 | AI가 정한 것: Q1~Q5, 하위 폴더 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-frame/intent.md` | 80-83 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-frame/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 관련 코드는 `docs/wiki/architecture/service-wiki.md`에 있음 |
| `wiki-frame/questions.md` | 5-10 | Q1 한 줄 설명의 언어 | `docs/adr/0030`, `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-frame/questions.md` | 11-15 | Q2 세션 시작 목록 | `docs/adr/0030` |
| `wiki-frame/questions.md` | 16-19 | Q3 규칙의 자리 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-frame/questions.md` | 20-24 | Q4 이미 있는 위키 폴더 | `docs/adr/0030`, `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-frame/questions.md` | 25-27 | Q5 paths | `docs/adr/0030` |
| `wiki-frame/cross-review.md` | 1-20 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-frame/cross-review.md` | 21 | 옛 목차 도구와 새 hook | `docs/wiki/architecture/docs-guard.md`의 "같은 파일이 하는 다른 일" |
| `wiki-frame/cross-review.md` | 22 | 자기 문서를 쓰는 프로젝트의 AGENTS.md | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-frame/cross-review.md` | 23 | 문서 언어의 판정법 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리" |
| `wiki-frame/cross-review.md` | 24 | 사람이 보는 기준 | 옮기지 않음: 이미 있음: `product/AGENTS.md`의 규칙 |
| `wiki-frame/cross-review.md` | 25 | 이름이 맞는 시험이 없어도 통과 | `docs/wiki/lessons/service-wiki.md`의 "시험과 완료 기준을 쓸 때" |
| `wiki-frame/cross-review.md` | 26 | 설명의 길이 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리" |
| `wiki-frame/cross-review.md` | 27 | 직접 만든 목차 | `docs/wiki/architecture/service-wiki.md`의 "목차" |
| `wiki-frame/cross-review.md` | 28 | 업데이트로 들어올 수 있는 페이지 | `docs/adr/0030` |
| `wiki-frame/cross-review.md` | 29-30 | Q1~Q5의 기록, 의견 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/adr/0030` |
| `wiki-frame/cross-review.md` | 31 | 목차 자리를 그대로 두는 대안 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)" |
| `wiki-frame/cross-review.md` | 32 | PR 둘로 나누는 대안 | 옮기지 않음: 그 작업의 진행 방법. 나누지 않고 끝남 |
| `wiki-ingest/intent.md` | 1-4 | 제목과 큰 그림의 자리 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-ingest/intent.md` | 5-13 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `wiki-ingest/intent.md` | 14-23 | 결정표와 아래 절을 가리키는 줄 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)", `docs/adr/0031` |
| `wiki-ingest/intent.md` | 24-39 | 스킬의 순서와 계획에 나오는 것 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `.claude/skills/pmx-wiki/SKILL.md` |
| `wiki-ingest/intent.md` | 40-41 | 예 | `.claude/skills/pmx-wiki/SKILL.md`의 "The plan"에 규칙으로 있음. 같은 예의 시험은 `docs/wiki/lessons/service-wiki.md`의 "스킬을 한 번 시험한 결과" |
| `wiki-ingest/intent.md` | 42-45 | 왜 | `docs/wiki/decisions/service-wiki.md`의 첫 문단들, `docs/adr/0031`의 "맥락", `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)", `docs/wiki/features/built-features.md` |
| `wiki-ingest/intent.md` | 46-48 | 범위 밖: 다른 작업 | 옮기지 않음: 다른 작업으로 나눈 목록이고 그 작업은 모두 끝남(`TASKS.md`의 T-135~T-143) |
| `wiki-ingest/intent.md` | 49-50 | 형식을 바꾸는 도구는 넣지 않음 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `wiki-ingest/intent.md` | 51-55 | 용어 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리" |
| `wiki-ingest/intent.md` | 56-58 | Q1 평소 말 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)", `docs/adr/0031` |
| `wiki-ingest/intent.md` | 59 | Q2 무시 규칙 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0031` |
| `wiki-ingest/intent.md` | 60 | Q2 확인 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `wiki-ingest/intent.md` | 61 | Q3 반영하는 길 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `wiki-ingest/intent.md` | 62-63 | Q4 대조, Q5 사람이 없는 실행 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)" |
| `wiki-ingest/intent.md` | 64-66 | 비밀, 계획에 보일 것, 정책을 거절하면 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)" |
| `wiki-ingest/intent.md` | 67-68 | 원본의 보관 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/adr/0031`의 "결과" |
| `wiki-ingest/intent.md` | 69-74 | AI가 정한 것 | `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)", `docs/wiki/architecture/wiki-filing.md`의 "한계와 확인하지 않은 것" |
| `wiki-ingest/intent.md` | 75-77 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-ingest/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 관련 코드는 `docs/wiki/architecture/wiki-filing.md`와 `docs/wiki/architecture/pmx-update.md`에 있음 |
| `wiki-ingest/questions.md` | 5-10 | Q1 평소 말 | `docs/adr/0031`, `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)" |
| `wiki-ingest/questions.md` | 11-15 | Q2 무시 규칙의 자리 | `docs/adr/0031` |
| `wiki-ingest/questions.md` | 16-21 | Q3 반영하는 길 | `docs/adr/0031`, `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)" |
| `wiki-ingest/questions.md` | 22-25 | Q4 대조 | `docs/adr/0031` |
| `wiki-ingest/questions.md` | 26-28 | Q5 사람이 없는 실행 | `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)" |
| `wiki-ingest/cross-review.md` | 1-20 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-ingest/cross-review.md` | 21 | 자기 문서 체계를 쓰는 프로젝트 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-ingest/cross-review.md` | 22 | 빈 결정 절, 대조의 기준 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `wiki-ingest/cross-review.md` | 23-26 | 비밀, 문서 속 지시, 정책의 거절, 원본 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)" |
| `wiki-ingest/cross-review.md` | 27 | files의 누락 | 옮기지 않음: 그때의 작업 목록. 이미 고침(`TASKS.md`의 T-140은 끝남) |
| `wiki-ingest/cross-review.md` | 28 | 반영하는 길의 범위 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기" |
| `wiki-ingest/cross-review.md` | 29 | 이미 쓰는 원본 폴더 | `docs/wiki/architecture/pmx-update.md`의 "파일 종류", `docs/adr/0031` |
| `wiki-ingest/cross-review.md` | 30 | 핵심 동작이 검사되지 않음 | `docs/wiki/architecture/wiki-filing.md`의 "한계와 확인하지 않은 것", `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)", `docs/wiki/lessons/service-wiki.md`의 "스킬을 한 번 시험한 결과" |
| `wiki-ingest/cross-review.md` | 31-32 | 새 스킬 없이 하는 대안 | `docs/wiki/decisions/service-wiki.md`의 "받은 문서 (T-140, AI)" |
| `wiki-in-services/intent.md` | 1-4 | 제목과 큰 그림의 자리 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-in-services/intent.md` | 5-6 | 무엇을 누구에게 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지", `docs/adr/0061` |
| `wiki-in-services/intent.md` | 7-9 | 기준 1, 2: 사용법의 자리 | `docs/adr/0061`, `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/intent.md` | 10 | 기준 3: 업데이트 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/intent.md` | 11 | 기준 4: 두 곳 | `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `wiki-in-services/intent.md` | 12-13 | 기준 5, 6: 첫 페이지 | `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `wiki-in-services/intent.md` | 14-17 | 아래 절을 가리키는 줄 | 옮기지 않음: 아래 절을 가리키는 줄. 그 절의 줄에 옮긴 곳이 있음 |
| `wiki-in-services/intent.md` | 18-22 | 사용법의 자리, 새 프로젝트, 연결, 업데이트 | `docs/adr/0061`, `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/intent.md` | 23-25 | 묻기와 첫 페이지 | `docs/wiki/architecture/wiki-filing.md`의 "묻기", `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `wiki-in-services/intent.md` | 26-34 | 그림 | `docs/wiki/architecture/wiki-filing.md`의 그림, "묻기" |
| `wiki-in-services/intent.md` | 35-39 | 왜 | `docs/adr/0061`의 "맥락", `docs/wiki/features/built-features.md` |
| `wiki-in-services/intent.md` | 40-44 | 범위 밖 | `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지"(원래 문서는 그대로). AI 지침은 영어로만 둠: `docs/wiki/architecture/guides.md`. 나머지는 끝난 다른 작업임 |
| `wiki-in-services/intent.md` | 45-49 | 용어 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리" |
| `wiki-in-services/intent.md` | 50-52 | Q1 파일의 모양 | `docs/adr/0061` |
| `wiki-in-services/intent.md` | 53 | Q2 고친 예전 사용법 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/intent.md` | 54 | Q3 첫 페이지의 자리 | `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/intent.md` | 55-56 | Q4, Q5 첫 페이지의 양과 때 | `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지", `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/intent.md` | 57 | Q6 주제 문서의 안내 파일 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)". 뒤에 T-240이 뺌: `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/intent.md` | 58-59 | Q7 목차 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리", `docs/adr/0061` |
| `wiki-in-services/intent.md` | 60-61 | 링크가 아니라 사본 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)", `docs/adr/0061` |
| `wiki-in-services/intent.md` | 62 | 누구의 파일인지 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/intent.md` | 63-64 | 사람이 볼 것 | `docs/wiki/architecture/wiki-filing.md`의 "한계와 확인하지 않은 것" |
| `wiki-in-services/intent.md` | 65-69 | AI가 정한 것 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)", `docs/adr/0061`의 "결과" |
| `wiki-in-services/intent.md` | 70-72 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-in-services/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 관련 코드는 `docs/wiki/architecture/pmx-update.md`에 있음 |
| `wiki-in-services/questions.md` | 5-9 | Q1 파일의 모양 | `docs/adr/0061` |
| `wiki-in-services/questions.md` | 10-13 | Q2 고친 예전 사용법 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/questions.md` | 14-18 | Q3 첫 페이지의 자리 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/questions.md` | 19-22 | Q4 첫 페이지의 양 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)", `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `wiki-in-services/questions.md` | 23-26 | Q5 첫 기획 때부터 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)", `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `wiki-in-services/questions.md` | 27-31 | Q6 주제 문서의 안내 파일 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/questions.md` | 32-34 | Q7 목차 | `docs/adr/0061` |
| `wiki-in-services/cross-review.md` | 1-17 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-in-services/cross-review.md` | 18-19 | 고친 파일의 기준, 둘 다 고친 경우 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/cross-review.md` | 20-21 | 일부 승인, overview.md의 때 | `.claude/skills/pmx-wiki/SKILL.md`의 "Always", `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `wiki-in-services/cross-review.md` | 22-26 | 새 출발: 중앙 링크 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/cross-review.md` | 27-33 | 구조와 운영: 언어 변경, 경로의 계약 | 옮기지 않음: 아래 결정표의 줄에 답이 있음(41~46줄) |
| `wiki-in-services/cross-review.md` | 34-39 | 결정표의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-in-services/cross-review.md` | 40-42 | 고친 파일, 둘 다 고친 경우, 누구의 파일 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-in-services/cross-review.md` | 43 | 일부 승인, 거절, 이름 충돌 | 옮기지 않음: 이미 있음: `.claude/skills/pmx-wiki/SKILL.md`의 "Always", "The plan" |
| `wiki-in-services/cross-review.md` | 44 | overview.md가 생기는 때 | `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `wiki-in-services/cross-review.md` | 45 | 언어를 바꾸거나 다시 돌린 경우 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", "파일 종류"에 이미 있음(옆 작업 폴더에 쓰고 고치지 않은 파일만 바꿈) |
| `wiki-in-services/cross-review.md` | 46 | 경로를 되돌리기 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙"(예전 자리를 알림) |
| `wiki-in-services/cross-review.md` | 47 | 첫 페이지의 비밀 | `docs/wiki/architecture/wiki-filing.md`의 "받은 문서를 정리하기", `.claude/skills/pmx-wiki/SKILL.md`의 "The first pages", `docs/wiki/architecture/wiki-filing.md`의 "첫 페이지" |
| `wiki-in-services/cross-review.md` | 48 | 이미 있는 폴더와 링크인 폴더 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/cross-review.md` | 49-50 | 이미 연결한 서비스, PLAN.md | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/cross-review.md` | 51 | 자기 문서 프로젝트의 지침 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/architecture/wiki-filing.md`의 "묻기" |
| `wiki-in-services/cross-review.md` | 52 | 문구 검사에 그침 | `docs/wiki/architecture/wiki-filing.md`의 "한계와 확인하지 않은 것" |
| `wiki-in-services/cross-review.md` | 53 | 업데이트의 경우들 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-in-services/cross-review.md` | 54-55 | 이름이 맞는 시험이 없어도 통과 | `docs/wiki/lessons/service-wiki.md`의 "시험과 완료 기준을 쓸 때" |
| `wiki-in-services/cross-review.md` | 56-63 | 새 출발의 결정 | `docs/wiki/decisions/service-wiki.md`의 "서비스에 넣기 (T-141, AI)" |
| `wiki-task-end/intent.md` | 1-4 | 제목과 큰 그림의 자리 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-task-end/intent.md` | 5-12 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/task-end-record.md`의 첫 문단, "무엇을 보나", "따로 돌리기" |
| `wiki-task-end/intent.md` | 13 | 한계 | `docs/wiki/architecture/task-end-record.md`의 "한계" |
| `wiki-task-end/intent.md` | 14-17 | 아래 절을 가리키는 줄 | 옮기지 않음: 아래 절을 가리키는 줄. 그 절의 줄에 옮긴 곳이 있음 |
| `wiki-task-end/intent.md` | 18-28 | 두 줄의 모양 | `docs/wiki/architecture/task-end-record.md`의 첫 절 |
| `wiki-task-end/intent.md` | 29-41 | 그림 | `docs/wiki/architecture/task-end-record.md`의 "흐름" |
| `wiki-task-end/intent.md` | 42-44 | 왜 | `docs/adr/0065`의 "맥락", `docs/wiki/architecture/task-end-record.md`의 첫 문단 |
| `wiki-task-end/intent.md` | 45-47 | 범위 밖: 내용의 판정, 점검 | `docs/wiki/architecture/task-end-record.md`의 "한계", `docs/wiki/architecture/wiki-check.md` |
| `wiki-task-end/intent.md` | 48-49 | 범위 밖: 작업 목록의 단계 | 옮기지 않음: 만들지 않은 화면. 단계를 정하는 것은 `docs/wiki/architecture/status-and-resume.md`에 있음 |
| `wiki-task-end/intent.md` | 50-52 | 용어 없음 | 옮기지 않음: 없다고 적은 줄 |
| `wiki-task-end/intent.md` | 53-55 | Q1 자리 | `docs/adr/0065`, `docs/wiki/architecture/task-end-record.md`의 "따로 돌리기" |
| `wiki-task-end/intent.md` | 56 | Q2 종류 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", `docs/adr/0065` |
| `wiki-task-end/intent.md` | 57 | Q3 모르는 낱말 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", `docs/adr/0065`(지금은 영어가 아닌 낱말도 실패함) |
| `wiki-task-end/intent.md` | 58 | Q4 페이지 확인 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", `docs/adr/0065` |
| `wiki-task-end/intent.md` | 59 | Q5 이유 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나" |
| `wiki-task-end/intent.md` | 60-61 | Q6 폴더나 줄이 없는 작업 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-task-end/intent.md` | 62-63 | 새로 끝난 작업의 뜻 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나" |
| `wiki-task-end/intent.md` | 64 | 읽는 줄의 범위 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나" |
| `wiki-task-end/intent.md` | 65 | 목차가 겹칠 때 | `docs/wiki/architecture/service-wiki.md`의 "목차". `.claude/skills/pmx-run/SKILL.md`에도 있음 |
| `wiki-task-end/intent.md` | 66 | 검사를 켠 프로젝트 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나" |
| `wiki-task-end/intent.md` | 67 | 따로 돌리는 명령 | `docs/wiki/architecture/task-end-record.md`의 "따로 돌리기" |
| `wiki-task-end/intent.md` | 68 | 공개될 수 있는 이유, 되풀이하는 글 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나" |
| `wiki-task-end/intent.md` | 69-70 | 자율 작업의 알림 | 옮기지 않음: 이미 있음: 리더의 지시문(`scripts/lib/auto/prompts.mjs`)과 `.claude/skills/pmx-run/SKILL.md`의 4절 |
| `wiki-task-end/intent.md` | 71-75 | AI가 정한 것 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나"(알림은 판정을 바꾸지 않음). 경로를 적는 꼴은 `.claude/skills/pmx-run/SKILL.md`에 있음 |
| `wiki-task-end/intent.md` | 76-78 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-task-end/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 관련 코드는 `docs/wiki/architecture/task-end-record.md`에 있음 |
| `wiki-task-end/questions.md` | 5-9 | Q1 자리 | `docs/adr/0065` |
| `wiki-task-end/questions.md` | 10-15 | Q2 종류 | `docs/adr/0065`, `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-task-end/questions.md` | 16-19 | Q3 모르는 낱말 | `docs/adr/0065` |
| `wiki-task-end/questions.md` | 20-25 | Q4 페이지 확인 | `docs/adr/0065` |
| `wiki-task-end/questions.md` | 26-29 | Q5 이유 | `docs/adr/0065` |
| `wiki-task-end/questions.md` | 30-33 | Q6 폴더가 없는 작업 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-task-end/cross-review.md` | 1-17 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-task-end/cross-review.md` | 18-21 | 버그 관점의 지적 | 옮기지 않음: 아래 결정표의 줄에 답이 있음(49~51줄) |
| `wiki-task-end/cross-review.md` | 22-26 | 새 출발: PR 확인 목록 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-task-end/cross-review.md` | 27-31 | 구조의 지적 | 옮기지 않음: 아래 결정표의 줄에 답이 있음(52~54줄) |
| `wiki-task-end/cross-review.md` | 32-40 | 결정표의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-task-end/cross-review.md` | 41-43 | 헛통과, 표시 지우기, 사라지는 종류 | `docs/wiki/architecture/task-end-record.md`의 "따로 돌리기", "무엇을 보나" |
| `wiki-task-end/cross-review.md` | 44 | 작업 전에도 통과하는 기준 | `docs/wiki/lessons/service-wiki.md`의 "시험과 완료 기준을 쓸 때" |
| `wiki-task-end/cross-review.md` | 45-47 | 새 번호, 이유에 적으면 안 되는 것, 종류가 없을 때 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", "한계" |
| `wiki-task-end/cross-review.md` | 48 | 주제 문서를 받을지 | `docs/adr/0065` |
| `wiki-task-end/cross-review.md` | 49-51 | 읽는 범위, 파일의 경우들, 줄이 없을 때 | `docs/wiki/architecture/task-end-record.md`의 "무엇을 보나", `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-task-end/cross-review.md` | 52 | 기준 브랜치가 없을 때 | `docs/wiki/architecture/task-end-record.md`의 "따로 돌리기" |
| `wiki-task-end/cross-review.md` | 53 | 겹친 번호 | 옮기지 않음: 이미 있음: 겹친 번호는 verify가 실패시킴(`docs/wiki/architecture/verify.md`) |
| `wiki-task-end/cross-review.md` | 54-55 | 옛 기록 문법 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-task-end/cross-review.md` | 56-63 | 새 출발의 결정 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/intent.md` | 1-4 | 제목과 큰 그림의 자리 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-lint/intent.md` | 5-8 | 무엇을 누구에게, 기준 1 | `docs/wiki/architecture/wiki-check.md`의 첫 문단, "끊어진 링크" |
| `wiki-lint/intent.md` | 9 | 기준 2: 서로 다른 내용과 시험 한 번 | `docs/wiki/architecture/wiki-check.md`의 표, `docs/wiki/lessons/service-wiki.md`의 "스킬을 한 번 시험한 결과" |
| `wiki-lint/intent.md` | 10-14 | 기준 3~7 | `docs/wiki/architecture/wiki-check.md`의 "명령", "낡았을 수 있는 페이지", "페이지가 없는 주제" |
| `wiki-lint/intent.md` | 15-18 | 아래 절을 가리키는 줄 | 옮기지 않음: 아래 절을 가리키는 줄. 그 절의 줄에 옮긴 곳이 있음 |
| `wiki-lint/intent.md` | 19-33 | 그림, 명령, 견준 줄 | `docs/wiki/architecture/wiki-check.md`의 그림, "명령", "낡았을 수 있는 페이지" |
| `wiki-lint/intent.md` | 34-36 | 왜 | `docs/adr/0066`의 "맥락" |
| `wiki-lint/intent.md` | 37-38 | 범위 밖: 낡았을 수 있는 페이지 고치기 | 옮기지 않음: 그때 하지 않은 일의 범위. 잰 수는 `docs/wiki/lessons/service-wiki.md`의 "스킬을 한 번 시험한 결과" |
| `wiki-lint/intent.md` | 39 | 범위 밖: 제목과 웹 주소 | `docs/wiki/architecture/wiki-check.md`의 "끊어진 링크" |
| `wiki-lint/intent.md` | 40-42 | 범위 밖: 저절로 돌리기, 결정 기록의 링크 | `docs/wiki/architecture/wiki-check.md`의 "끊어진 링크", `docs/adr/0066` |
| `wiki-lint/intent.md` | 43-45 | 용어 없음 | 옮기지 않음: 없다고 적은 줄 |
| `wiki-lint/intent.md` | 46-48 | Q1 나누기 | `docs/wiki/architecture/wiki-check.md`의 표, `docs/adr/0066` |
| `wiki-lint/intent.md` | 49 | Q2 끊어진 링크 | `docs/wiki/architecture/wiki-check.md`의 "끊어진 링크", `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/intent.md` | 50 | Q3 낡았을 수 있는 페이지 | `docs/wiki/architecture/wiki-check.md`의 "낡았을 수 있는 페이지" |
| `wiki-lint/intent.md` | 51 | Q4 여전히 맞는 페이지 | `docs/wiki/architecture/wiki-check.md`의 "낡았을 수 있는 페이지" |
| `wiki-lint/intent.md` | 52 | Q5 페이지가 없는 주제 | `docs/wiki/architecture/wiki-check.md`의 "페이지가 없는 주제" |
| `wiki-lint/intent.md` | 53-54 | Q6 언제 | `docs/wiki/architecture/wiki-check.md`의 "명령" |
| `wiki-lint/intent.md` | 55-56 | 페이지의 글을 믿지 않기 | `docs/wiki/architecture/wiki-check.md`의 "낡았을 수 있는 페이지" |
| `wiki-lint/intent.md` | 57-58 | 사람이 볼 것 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/intent.md` | 59-63 | AI가 정한 것 | `docs/wiki/architecture/wiki-check.md`의 "한계", `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/intent.md` | 64-66 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-lint/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 관련 코드는 `docs/wiki/architecture/wiki-check.md`에 있음 |
| `wiki-lint/questions.md` | 5-6 | 그때 pmaster의 위키로 잰 것 | `docs/wiki/lessons/service-wiki.md`의 "스킬을 한 번 시험한 결과" |
| `wiki-lint/questions.md` | 7-11 | Q1 나누기 | `docs/adr/0066` |
| `wiki-lint/questions.md` | 12-17 | Q2 끊어진 링크 | `docs/adr/0066`, `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/questions.md` | 18-21 | Q3 낡은 페이지를 세는 법 | `docs/adr/0066` |
| `wiki-lint/questions.md` | 22-27 | Q4 여전히 맞는 페이지 | `docs/adr/0066` |
| `wiki-lint/questions.md` | 28-32 | Q5 페이지가 없는 주제 | `docs/wiki/architecture/wiki-check.md`의 "페이지가 없는 주제", `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/questions.md` | 33-35 | Q6 언제 | `docs/adr/0066` |
| `wiki-lint/cross-review.md` | 1-17 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-lint/cross-review.md` | 18-23 | 버그 관점의 지적 | 옮기지 않음: 아래 결정표의 줄에 답이 있음(41~45줄) |
| `wiki-lint/cross-review.md` | 24-27 | 새 출발: 셀 수 있는 검사만 먼저 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/cross-review.md` | 28-32 | 구조: 선택 적용, 순서와 성능 | 옮기지 않음: 아래 결정표의 줄에 답이 있음(46~47줄) |
| `wiki-lint/cross-review.md` | 33-40 | 결정표의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-lint/cross-review.md` | 41-43 | 빠지는 기준, 잘린 기록, 위키가 없을 때 | `docs/wiki/architecture/wiki-check.md`의 "명령", "낡았을 수 있는 페이지" |
| `wiki-lint/cross-review.md` | 44-45 | 끝난 기능의 기준, 링크의 꼴 | `docs/wiki/architecture/wiki-check.md`의 "페이지가 없는 주제", "끊어진 링크" |
| `wiki-lint/cross-review.md` | 46 | 선택 적용부터 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/cross-review.md` | 47-49 | 순서, squash, 옮긴 코드 | `docs/wiki/architecture/wiki-check.md`의 "낡았을 수 있는 페이지" |
| `wiki-lint/cross-review.md` | 50-51 | 페이지의 글이 인자가 됨, 점검의 안전 규칙 | `docs/wiki/architecture/wiki-check.md`의 "낡았을 수 있는 페이지", `.claude/skills/pmx-wiki/SKILL.md`의 "The check" |
| `wiki-lint/cross-review.md` | 52-53 | 서로 다른 내용, 견준 줄 뒤의 변경 | `docs/wiki/architecture/wiki-check.md`의 표, "낡았을 수 있는 페이지" |
| `wiki-lint/cross-review.md` | 54-55 | 업데이트 미리보기 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-lint/cross-review.md` | 56-63 | 새 출발의 결정 | `docs/wiki/decisions/service-wiki.md`의 "작업 끝의 기록과 점검 (T-135, T-136, AI)" |
| `wiki-autonomous-work/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-autonomous-work/intent.md` | 6-8 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 옮긴 결과는 `docs/wiki/architecture/autonomous-runner.md`와 이어진 페이지들임 |
| `wiki-autonomous-work/intent.md` | 9-19 | 결정표 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-autonomous-work/intent.md` | 20-36 | 만든 페이지의 표 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음. 지금 어느 파일이 어느 페이지인지는 `docs/wiki/architecture/autonomous-runner.md`의 표에 있음 |
| `wiki-autonomous-work/intent.md` | 37 | 옮긴 기록을 남김 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-autonomous-work/intent.md` | 38 | 작은 페이지에서 빠진 파일은 검사가 모름 | `docs/wiki/architecture/service-wiki.md`의 "한계", `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일이 어느 페이지인가" |
| `wiki-autonomous-work/intent.md` | 39-41 | 가리키던 곳, 견본과 원본 | 옮기지 않음: 그때 고친 파일의 목록. 모두 고쳤고 견본은 지움 |
| `wiki-autonomous-work/intent.md` | 42-45 | 왜 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/architecture/autonomous-runner.md` |
| `wiki-autonomous-work/intent.md` | 46-47 | 범위 밖: 다른 작업 | 옮기지 않음: 다른 작업으로 나눈 목록이고 그 작업은 끝남(`TASKS.md`의 T-142, T-143) |
| `wiki-autonomous-work/intent.md` | 48-49 | 범위 밖: 옛 경로 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-autonomous-work/intent.md` | 50-51 | 범위 밖: 설치 목록의 옛 경로, 코드와 견주기 | 옮기지 않음: 앞의 것은 이미 고침(`scripts/lib/install/install.mjs`에 그 줄이 없음). 뒤의 것은 `product/features/wiki-autonomous-work/progress.md`에 확인 못 함으로 남음 |
| `wiki-autonomous-work/intent.md` | 52-55 | 용어 없음 | 옮기지 않음: 없다고 적은 줄 |
| `wiki-autonomous-work/intent.md` | 56-57 | 원본 문장에서 고치는 것 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-autonomous-work/intent.md` | 58 | 머지 조건은 정책 페이지에만 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/policy/autonomous-merge.md` |
| `wiki-autonomous-work/intent.md` | 59-60 | 고치지 않은 틈 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-autonomous-work/intent.md` | 61-63 | AI가 정한 것: files에 적는 페이지 | 옮기지 않음: 이미 있음: `docs/wiki/architecture/split-work.md`의 겹침 규칙과 `.claude/skills/pmx-run/SKILL.md` |
| `wiki-autonomous-work/intent.md` | 64-65 | AI가 정한 것: 끊긴 링크 | `docs/wiki/architecture/wiki-check.md`의 "끊어진 링크" |
| `wiki-autonomous-work/intent.md` | 66-68 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-autonomous-work/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 읽기 연결은 `docs/wiki/architecture/docs-guard.md`에 있음 |
| `wiki-autonomous-work/questions.md` | 5-9 | Q1 페이지의 수 | 옮기지 않음: 이미 있음: 나눈 결과는 `docs/wiki/architecture/autonomous-runner.md`의 표. 100줄 규칙은 `docs/wiki/README.md` |
| `wiki-autonomous-work/questions.md` | 10-14 | Q2 paths | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-autonomous-work/questions.md` | 15-18 | Q3 글을 줄이는 정도 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-autonomous-work/questions.md` | 19-21 | Q4 한계의 자리 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-autonomous-work/cross-review.md` | 1-22 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-autonomous-work/cross-review.md` | 23-25 | 틈의 우회 방법, 성긴 표, 대조의 기록 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-autonomous-work/cross-review.md` | 26 | 상관없는 것은 읽지 않게 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-autonomous-work/cross-review.md` | 27 | 열린 작업의 경로 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-autonomous-work/cross-review.md` | 28 | 겹친 머지 조건 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-autonomous-work/cross-review.md` | 29 | moved.md를 남김 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-autonomous-work/cross-review.md` | 30-31 | 파일을 먼저 나누는 대안 | 옮기지 않음: 작업 순서의 대안이고 그 작업은 모두 끝남(`TASKS.md`의 T-131, T-141, T-142) |
| `wiki-topics/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-topics/intent.md` | 6-8 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 옮긴 결과는 `docs/wiki/architecture/pmx-update.md`와 이어진 페이지들임 |
| `wiki-topics/intent.md` | 9-15 | 결정표: 페이지, 읽기 연결, 글 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-topics/intent.md` | 16-19 | 결정표: 주제 문서의 안내 파일, 가리키는 줄 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-topics/intent.md` | 20-31 | 만든 페이지의 표 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/pmx-update.md`, `docs/wiki/architecture/pmx-update-safety.md`, `docs/wiki/operations/release-signing.md`, `docs/wiki/architecture/protected-approval.md`, `docs/wiki/architecture/status-and-resume.md` |
| `wiki-topics/intent.md` | 32 | 안전장치 쪽까지 읽는 파일 | 옮기지 않음: 이미 있음: `docs/wiki/architecture/pmx-update-safety.md`의 `paths` |
| `wiki-topics/intent.md` | 33 | 만들 때의 기록이라고 밝히기 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/features/built-features.md`, `docs/wiki/architecture/claude-code-behavior.md` |
| `wiki-topics/intent.md` | 34 | 다른 언어 README의 링크 | 옮기지 않음: 이미 있음: `README.md`와 `README.zh.md`의 링크에 한국어 문서라고 적혀 있음 |
| `wiki-topics/intent.md` | 35 | 옮긴 기록 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-topics/intent.md` | 36-38 | 가리키던 곳, 설치 목록 | 옮기지 않음: 그때 고친 파일의 목록. 이미 고침(`scripts/lib/install/install.mjs`에 그 줄이 없음) |
| `wiki-topics/intent.md` | 39-42 | 왜 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-topics/intent.md` | 43-44 | 범위 밖: 옛 결정 기록 폴더 | 옮기지 않음: 이미 있음: `docs/project/README.md`가 그 폴더를 설명함 |
| `wiki-topics/intent.md` | 45-46 | 범위 밖: 다른 작업 | 옮기지 않음: 다른 작업으로 나눈 목록이고 그 작업은 끝남(`TASKS.md`의 T-141, T-143, T-240) |
| `wiki-topics/intent.md` | 47 | 범위 밖: 옛 경로 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-topics/intent.md` | 48-49 | 범위 밖: 코드와 다시 견주기 | 옮기지 않음: `product/features/wiki-topics/progress.md`에 확인 못 함으로 남음 |
| `wiki-topics/intent.md` | 50-52 | 용어 없음 | 옮기지 않음: 없다고 적은 줄 |
| `wiki-topics/intent.md` | 53-54 | 원본 문장에서 고치는 것 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-topics/intent.md` | 55 | 고치지 않은 틈 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-topics/intent.md` | 56 | 기능 목록의 바뀐 줄 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/features/built-features.md` |
| `wiki-topics/intent.md` | 57-58 | main이 원본을 고치면 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기", `docs/wiki/lessons/service-wiki.md`의 "겪은 일" |
| `wiki-topics/intent.md` | 59-61 | AI가 정한 것: 앞으로 더하지 않음 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-topics/intent.md` | 62-63 | AI가 정한 것: 영어 원본 | `docs/wiki/decisions/service-wiki.md`의 "큰 방향 (hyeonjun)"(중복 문서는 지움) |
| `wiki-topics/intent.md` | 64-66 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-topics/questions.md` | 1-4 | 질문의 맥락 | 옮기지 않음: 그때의 상황 설명. 방법은 `docs/wiki/architecture/wiki-filing.md`에 있음 |
| `wiki-topics/questions.md` | 5-11 | Q1 업데이트 문서를 나누기 | 옮기지 않음: 이미 있음: `docs/wiki/architecture/pmx-update.md`, `docs/wiki/architecture/pmx-update-safety.md`, `docs/wiki/operations/release-signing.md`와 그 `paths` |
| `wiki-topics/questions.md` | 12-17 | Q2 기능 목록 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-topics/questions.md` | 18-22 | Q3 실험 기록 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/architecture/claude-code-behavior.md` |
| `wiki-topics/questions.md` | 23-25 | Q4 비워진 폴더 | `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-topics/cross-review.md` | 1-22 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-topics/cross-review.md` | 23-24 | 페이지 표와 고칠 목록에 빠진 것 | 옮기지 않음: 그때의 목록. 이미 고침: `docs/wiki/architecture/pmx-update.md`, `docs/adr/0008`에 있음 |
| `wiki-topics/cross-review.md` | 25 | 옮긴 기록에 다시 나오는 방법 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-topics/cross-review.md` | 26 | main이 원본을 고친 경우 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-topics/cross-review.md` | 27 | 기능 목록의 낡은 줄 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-topics/cross-review.md` | 28-29 | 링크 검사의 범위, 다른 언어의 README | 옮기지 않음: 그때 고친 것. 결정 기록의 링크는 지금도 점검이 보지 않음(`docs/wiki/architecture/wiki-check.md`의 "끊어진 링크") |
| `wiki-topics/cross-review.md` | 30 | 기능 목록을 결정에 두는 대안 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-update-checks/intent.md` | 1-6 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차. 기준을 승인한 사람은 `product/features/wiki-update-checks/progress.md`에 있음 |
| `wiki-update-checks/intent.md` | 7-13 | 무엇이 잘못됐나 | `docs/wiki/lessons/service-wiki.md`의 "겪은 일", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-update-checks/intent.md` | 14-17 | 고침: 준비 worktree에 없는 파일 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/lessons/service-wiki.md`의 "겪은 일" |
| `wiki-update-checks/intent.md` | 18 | 고침: 빈 위키 폴더 | `docs/wiki/architecture/service-wiki.md`의 "켜는 표시", `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙" |
| `wiki-update-checks/intent.md` | 19 | 고침: 모두 읽기 | `docs/wiki/architecture/service-wiki.md`의 "문서의 자리" |
| `wiki-update-checks/intent.md` | 20 | 고침: 옮긴 주제 문서의 paths | `docs/wiki/architecture/service-wiki.md`의 "주제 문서를 옮길 때" |
| `wiki-update-checks/intent.md` | 21-22 | 고침: 옛 링크를 알림 | `docs/wiki/architecture/pmx-update.md`의 "반영할 때의 규칙", `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-update-checks/intent.md` | 23-27 | 범위 밖 | `docs/wiki/architecture/service-wiki.md`의 "한계" |
| `wiki-update-checks/intent.md` | 28-30 | AI가 정한 것: 파일로 견줌 | `docs/wiki/architecture/service-wiki.md`의 "주제 문서를 옮길 때", `docs/wiki/decisions/service-wiki.md`의 "틀과 목차 (T-134, T-139, T-156, AI)" |
| `wiki-update-checks/intent.md` | 31-32 | AI가 정한 것: 사용법의 한 줄 | 옮기지 않음: 그때 두 언어의 문서를 맞춘 한 줄. 지금 글은 `docs/pmaster/how-it-works.ko.md`에 있음 |
| `wiki-update-checks/intent.md` | 33-35 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-finished-plans/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-finished-plans/intent.md` | 6-8 | 무엇을 누구에게, 성공 기준 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기", `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-finished-plans/intent.md` | 9-21 | 결정표 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/intent.md` | 22-34 | 첫 주제의 페이지 표 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/guard-commands.md`, `docs/wiki/architecture/guard-deploys-and-patches.md`, `docs/wiki/architecture/script-entry-points.md`, `docs/wiki/decisions/guard.md`, `docs/wiki/lessons/guard.md` |
| `wiki-finished-plans/intent.md` | 35-37 | 옮긴 기록, 지우는 것, 순서 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/intent.md` | 38 | 지우기 전에 확인한 것 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". T-023의 줄은 이미 고침 |
| `wiki-finished-plans/intent.md` | 39 | 기록이 가리키는 수 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 이 수는 이미 있음: `docs/wiki/lessons/guard.md` |
| `wiki-finished-plans/intent.md` | 40-41 | 고칠 결정 기록의 줄 | 옮기지 않음: 이미 고침: `docs/adr/0062` |
| `wiki-finished-plans/intent.md` | 42-59 | 나눈 표 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/lessons/service-wiki.md`의 "대조가 찾은 것". 기능마다 어느 작업이 옮겼는지는 `scripts/test/wiki-finished-plans.test.mjs`의 `PIECES`에 있음 |
| `wiki-finished-plans/intent.md` | 60-61 | 빼 둔 기획서, 마지막에 옮기는 것 | `docs/wiki/lessons/service-wiki.md`의 "옮길 때". 아직 남은 셋은 `TASKS.md`의 T-265에 적음 |
| `wiki-finished-plans/intent.md` | 62 | acceptance.json을 고치려는 작업 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기"(그 파일은 늘 남김) |
| `wiki-finished-plans/intent.md` | 63-64 | 그 밖의 파일 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/intent.md` | 65-73 | 나머지 작업이 따를 방법 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/intent.md` | 74-77 | 왜 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기", `docs/wiki/decisions/guard.md` |
| `wiki-finished-plans/intent.md` | 78-80 | 범위 밖: 다른 주제, guard의 동작 | 옮기지 않음: 다른 작업의 목록. 주제 열은 끝났고 T-121과 T-233은 `TASKS.md`에 있음 |
| `wiki-finished-plans/intent.md` | 81-83 | 범위 밖: 결정 기록의 내용, 옛 경로 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/intent.md` | 84-86 | 용어 없음 | 옮기지 않음: 없다고 적은 줄 |
| `wiki-finished-plans/intent.md` | 87-89 | 코드를 보고 적기, 정한 쪽 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/intent.md` | 90 | 내용이 없는 기획서 | 옮기지 않음: 그 기획서 하나의 처리. 이미 있음: `product/features/wiki-finished-plans/moved.md` |
| `wiki-finished-plans/intent.md` | 91-92 | 더하는 작업의 제목 | 옮기지 않음: 그 실행에서 작업을 더한 방법. 번호나 제목이 같은 줄을 이어 쓰는 것은 이미 있음: `scripts/lib/auto/prompts.mjs` |
| `wiki-finished-plans/intent.md` | 93-95 | AI가 정한 것: guard를 둘로 | 옮기지 않음: 이미 있음: 두 페이지 `docs/wiki/architecture/guard-commands.md`, `docs/wiki/architecture/guard-deploys-and-patches.md` |
| `wiki-finished-plans/intent.md` | 96-97 | AI가 정한 것: 시험 파일 하나 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-finished-plans/intent.md` | 98-100 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-finished-plans/questions.md` | 1-4 | 질문의 맥락 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 그때의 개수는 상황 설명임 |
| `wiki-finished-plans/questions.md` | 5-8 | Q1 나누기 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-finished-plans/questions.md` | 9-12 | Q2 옮기는 것 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/questions.md` | 13-17 | Q3 고치지 않은 빈틈 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/questions.md` | 18-21 | Q4 이번 실행에서 이어 할 주제 | 옮기지 않음: 그 실행의 진행 방법이고 끝남. 정한 것은 `product/features/wiki-finished-plans/progress.md`에 있음 |
| `wiki-finished-plans/cross-review.md` | 1-17 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-finished-plans/cross-review.md` | 18-24 | 버그 관점의 지적 | 옮기지 않음: 아래 결정표의 줄에 답이 있음(46~49줄) |
| `wiki-finished-plans/cross-review.md` | 25-28 | 새 출발: 원본을 보관 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-finished-plans/cross-review.md` | 29-33 | 구조의 지적 | 옮기지 않음: 아래 결정표의 줄에 답이 있음(51~52줄) |
| `wiki-finished-plans/cross-review.md` | 34-45 | 결정표의 머리, 다른 검토자 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-finished-plans/cross-review.md` | 46-48 | 줄마다 덮기, 경로만 고치기, 대조와 삭제의 순서 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/cross-review.md` | 49 | 끝나지 않은 작업이 쓰는 기능 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/cross-review.md` | 50 | 원본을 두는 대안 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-finished-plans/cross-review.md` | 51-53 | 크기, 두 주제, 빠진 파일 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기", `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-finished-plans/cross-review.md` | 54 | readable-code는 T-108 뒤 | 옮기지 않음: 아직 남은 작업이라 `TASKS.md`의 T-265에 적음 |
| `wiki-finished-plans/cross-review.md` | 55-56 | 빈틈의 꼴, 한 줄로 덮는 기록 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-finished-plans/cross-review.md` | 57-60 | T-023, 결정 기록, 가리키는 수 | 옮기지 않음: 이미 고침: `docs/wiki/decisions/guard.md`, `docs/wiki/lessons/guard.md`, `docs/adr/0062` |
| `wiki-finished-plans/cross-review.md` | 61-68 | 새 출발의 결정 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-plans-verify/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-verify/intent.md` | 6-12 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-verify/acceptance.json`에 있음 |
| `wiki-plans-verify/intent.md` | 13-27 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/verify.md`, `docs/wiki/architecture/comparison-base.md`, `docs/wiki/architecture/test-counting.md`, `docs/wiki/architecture/check-commands.md`, `docs/wiki/architecture/stop-hook.md`, `docs/wiki/decisions/verify.md`, `docs/wiki/lessons/verify.md`. 커밋은 `product/features/wiki-plans-verify/progress.md`에 있음 |
| `wiki-plans-verify/intent.md` | 28-34 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음 |
| `wiki-plans-verify/intent.md` | 35-37 | AI가 정한 것: 기준을 묶음 | `docs/wiki/lessons/service-wiki.md`의 "시험과 완료 기준을 쓸 때" |
| `wiki-plans-verify/intent.md` | 38-39 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지와 그 `paths`(`docs/wiki/architecture/verify.md`). 100줄 규칙은 `docs/wiki/README.md` |
| `wiki-plans-verify/intent.md` | 40-42 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-review/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-review/intent.md` | 6-12 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-review/acceptance.json`에 있음 |
| `wiki-plans-review/intent.md` | 13-24 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/review.md`, `docs/wiki/architecture/subscribed-codex.md`, `docs/wiki/decisions/review.md`, `docs/wiki/lessons/review.md`. 커밋은 `product/features/wiki-plans-review/progress.md`에 있음 |
| `wiki-plans-review/intent.md` | 25-31 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음. T-111은 `TASKS.md`에 있음 |
| `wiki-plans-review/intent.md` | 32-36 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지 `docs/wiki/architecture/review.md`, `docs/wiki/architecture/subscribed-codex.md` |
| `wiki-plans-review/intent.md` | 37-39 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-check-speed/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-check-speed/intent.md` | 6-12 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-check-speed/acceptance.json`에 있음 |
| `wiki-plans-check-speed/intent.md` | 13-28 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/red-check.md`, `docs/wiki/architecture/check-proof.md`, `docs/wiki/architecture/ci-checks.md`, `docs/wiki/architecture/landing.md`, `docs/wiki/decisions/check-speed.md`, `docs/wiki/lessons/check-speed.md`. 커밋은 `product/features/wiki-plans-check-speed/progress.md`에 있음. 기획서가 없는 기능을 옮기는 법은 `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-plans-check-speed/intent.md` | 29-35 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음. T-084는 `TASKS.md`에 있음 |
| `wiki-plans-check-speed/intent.md` | 36-40 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지 `docs/wiki/decisions/check-speed.md`, `docs/wiki/architecture/check-proof.md` |
| `wiki-plans-check-speed/intent.md` | 41-43 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-auto-start/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-auto-start/intent.md` | 6-12 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-auto-start/acceptance.json`에 있음 |
| `wiki-plans-auto-start/intent.md` | 13-25 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/autonomous-report.md`, `docs/wiki/architecture/autonomous-start.md`, `docs/wiki/decisions/autonomous-start.md`, `docs/wiki/lessons/autonomous-start.md`. 커밋은 `product/features/wiki-plans-auto-start/progress.md`에 있음. 기획서가 없는 기능을 옮기는 법은 `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-plans-auto-start/intent.md` | 26-31 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음 |
| `wiki-plans-auto-start/intent.md` | 32-37 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지 `docs/wiki/architecture/autonomous-report.md`, `docs/wiki/decisions/autonomous-start.md`, `docs/wiki/architecture/review.md` |
| `wiki-plans-auto-start/intent.md` | 38-40 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-auto-judge/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-auto-judge/intent.md` | 6-12 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-auto-judge/acceptance.json`에 있음 |
| `wiki-plans-auto-judge/intent.md` | 13-23 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/autonomous-merge-gate.md`, `docs/wiki/architecture/autonomous-resume.md`, `docs/wiki/decisions/autonomous-judging.md`, `docs/wiki/lessons/autonomous-judging.md`. 커밋은 `product/features/wiki-plans-auto-judge/progress.md`에 있음 |
| `wiki-plans-auto-judge/intent.md` | 24-29 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음. T-094는 `TASKS.md`에 있음 |
| `wiki-plans-auto-judge/intent.md` | 30-33 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지 `docs/wiki/decisions/autonomous-judging.md`, `docs/wiki/lessons/autonomous-judging.md` |
| `wiki-plans-auto-judge/intent.md` | 34-36 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-auto-git/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-auto-git/intent.md` | 6-12 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-auto-git/acceptance.json`에 있음 |
| `wiki-plans-auto-git/intent.md` | 13-25 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/split-work.md`, `docs/wiki/architecture/autonomous-parallel.md`, `docs/wiki/decisions/autonomous-git.md`, `docs/wiki/lessons/autonomous-git.md`. 커밋은 `product/features/wiki-plans-auto-git/progress.md`에 있음. 기획서가 없는 기능을 옮기는 법은 `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기" |
| `wiki-plans-auto-git/intent.md` | 26-31 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음 |
| `wiki-plans-auto-git/intent.md` | 32-36 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지 `docs/wiki/architecture/split-work.md`, `docs/wiki/decisions/autonomous-git.md` |
| `wiki-plans-auto-git/intent.md` | 37-39 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-guides/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-guides/intent.md` | 6-7 | 무엇을 누구에게 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 만든 페이지는 `docs/wiki/architecture/guides.md` |
| `wiki-plans-guides/intent.md` | 8 | 바뀐 동작: 지침을 고치기 전에 읽기 | `docs/wiki/architecture/docs-guard.md`의 "읽어야 하는 문서", `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-plans-guides/intent.md` | 9-13 | 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-guides/acceptance.json`에 있음 |
| `wiki-plans-guides/intent.md` | 14-25 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/guides.md`, `docs/wiki/architecture/writing-templates.md`, `docs/wiki/decisions/design-and-guides.md`, `docs/wiki/lessons/design-and-guides.md`. 커밋은 `product/features/wiki-plans-guides/progress.md`에 있음 |
| `wiki-plans-guides/intent.md` | 26 | 문서 guard의 변경과 그 범위 | `docs/wiki/architecture/docs-guard.md`의 "읽어야 하는 문서", `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/lessons/service-wiki.md`의 "겪은 일" |
| `wiki-plans-guides/intent.md` | 27-28 | 기획서가 아닌 파일 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 정한 것은 `product/features/wiki-plans-guides/progress.md`에 있음 |
| `wiki-plans-guides/intent.md` | 29-35 | 범위 밖, 용어 | `docs/wiki/architecture/service-wiki.md`의 "한계"(듣지 않는 `paths`는 알리지 않음). 참고 문서 폴더는 읽지 않고 고침: `docs/wiki/architecture/docs-guard.md`의 "읽어야 하는 문서" |
| `wiki-plans-guides/intent.md` | 36-40 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: `docs/wiki/architecture/guides.md`, `docs/wiki/architecture/design-canvas.md`, `docs/wiki/architecture/pmx-update-safety.md` |
| `wiki-plans-guides/intent.md` | 41-42 | AI가 정한 것: 지침만 뺌 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-plans-guides/intent.md` | 43-45 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-guides/cross-review.md` | 1-22 | 검토 틀의 머리 | 옮기지 않음: 검토 틀의 머리(날짜, 자리, 빈 표)로 적힌 지적이 없음 |
| `wiki-plans-guides/cross-review.md` | 23-25 | 요약, 읽을 문서, 다른 프로젝트 | `docs/wiki/architecture/docs-guard.md`의 "읽어야 하는 문서". 그때의 기획 글은 이미 고침 |
| `wiki-plans-guides/cross-review.md` | 26 | 기준이 보지 않는 것 | 옮기지 않음: 그 작업에서 직접 확인하고 `product/features/wiki-plans-guides/progress.md`에 적음 |
| `wiki-plans-guides/cross-review.md` | 27-28 | 대조를 시험이 판정하지 못함 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기", `docs/wiki/architecture/wiki-filing.md`의 "한계와 확인하지 않은 것" |
| `wiki-plans-guides/cross-review.md` | 29-33 | hook 변경을 나누는 대안 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)", `docs/wiki/lessons/service-wiki.md`의 "겪은 일" |
| `wiki-plans-guides/cross-review.md` | 34 | 표시만 하는 대안 | `docs/wiki/decisions/service-wiki.md`의 "옛 문서와 기획서를 옮기기 (T-137, T-142, T-143, T-243~T-252, AI)" |
| `wiki-plans-projects/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-projects/intent.md` | 6-13 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-projects/acceptance.json`에 있음 |
| `wiki-plans-projects/intent.md` | 14-28 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/new-project.md`, `docs/wiki/architecture/adopt.md`, `docs/wiki/architecture/env-files.md`, `docs/wiki/architecture/ai-level.md`, `docs/wiki/architecture/nextjs-structure.md`, `docs/wiki/decisions/projects.md`, `docs/wiki/lessons/projects.md`. 커밋은 `product/features/wiki-plans-projects/progress.md`에 있음 |
| `wiki-plans-projects/intent.md` | 29 | 시험이 읽던 기획서 | 옮기지 않음: 이미 고침: `scripts/test/stack-structure.test.mjs`가 새 페이지를 읽음 |
| `wiki-plans-projects/intent.md` | 30-31 | 기획서가 아닌 파일 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 정한 것은 `product/features/wiki-plans-projects/progress.md`에 있음 |
| `wiki-plans-projects/intent.md` | 32-38 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음 |
| `wiki-plans-projects/intent.md` | 39-42 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지 `docs/wiki/architecture/new-project.md`, `docs/wiki/architecture/adopt.md`, `docs/wiki/architecture/env-files.md`, `docs/wiki/architecture/ai-level.md` |
| `wiki-plans-projects/intent.md` | 43-44 | AI가 정한 것: 기준이 없던 기능 | 옮기지 않음: 이미 있음: `scripts/test/wiki-finished-plans.test.mjs`의 `noCriteria` |
| `wiki-plans-projects/intent.md` | 45-47 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
| `wiki-plans-update-status/intent.md` | 1-5 | 제목, 상태, 계기 | 옮기지 않음: 기획의 절차(제목, 상태, 계기, 큰 그림의 자리) |
| `wiki-plans-update-status/intent.md` | 6-13 | 무엇을 누구에게, 성공 기준, 결정표 | `docs/wiki/architecture/wiki-filing.md`의 "끝난 기획서를 옮기기". 완료 기준은 `product/features/wiki-plans-update-status/acceptance.json`에 있음 |
| `wiki-plans-update-status/intent.md` | 14-28 | 만든 페이지의 표와 원본의 커밋 | 옮기지 않음: 그때 만든 페이지의 목록이고 이미 있음: `docs/wiki/architecture/docs-guard.md`, `docs/wiki/architecture/records.md`, `docs/wiki/decisions/update-and-records.md`, `docs/wiki/lessons/update-and-records.md`. 커밋은 `product/features/wiki-plans-update-status/progress.md`에 있음 |
| `wiki-plans-update-status/intent.md` | 29-35 | 범위 밖, 용어 | 옮기지 않음: 그 작업의 범위와 용어. 동작은 바꾸지 않았음 |
| `wiki-plans-update-status/intent.md` | 36-40 | AI가 정한 것: 페이지를 나눔 | 옮기지 않음: 이미 있음: 나눈 페이지 `docs/wiki/architecture/docs-guard.md`, `docs/wiki/architecture/records.md`, `docs/wiki/decisions/update-and-records.md` |
| `wiki-plans-update-status/intent.md` | 41-43 | 되돌리기 어려운 결정 없음 | 옮기지 않음: 없다고 적은 줄. 지운 문서와 옮긴 자리는 git에서 되살릴 수 있음 |
