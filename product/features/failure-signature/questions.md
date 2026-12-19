# T-029 결정 질문: 쌓인 실수 기록 정리

배경: `scripts/verify`는 실패마다 서명(검사 이름 + 첫 오류 줄에서 숫자·경로를 뺀 글)을 만들어 실수 기록(`.pmaster/mistakes.jsonl`, 사람의 main checkout, git 밖)에 적는다. 같은 서명이 두 작업에서 나오면 `scripts/mistakes due`에 나오고, 같은 서명이 3번 연달아 나오면 STOP이다(ADR 0004, 사람이 확인). 지금 23묶음이 쌓였다. 가장 큰 묶음(10개 작업)은 서명이 통과한 테스트 줄(`✔ a change that keeps or adds assertions passes`)이다. 낱말 assert 때문에 오류 줄로 골라졌고, 10건의 실제 원인은 서로 다르다. 계획 전체는 `product/features/failure-signature/intent.md`.

1. **자율 작업이 서명 규칙을 고쳐도 되는가**: 서명은 STOP 횟수의 입력이다. 세는 규칙은 바꾸지 않는다. 남은 실제 실패 54건에서 새 규칙은 모두 첫 실패 테스트(✖)를 골랐고, 같은 원인의 연속 3회는 여전히 같은 서명이었다. (a) 고친다 (b) 패치로만 남기고 사람이 정한다. 추천: a. 파일 머리말이 약속한 "다른 실패는 다르게"를 되살리는 버그 수정이다.
2. **두 번 적히는 것도 함께 고칠지**: 한 테스트 실패가 검사 줄과 acceptance 줄에 함께 나오면 한 줄만 남기는 코드가 이미 있는데, 걸린 시간(ms)이 달라 node 테스트에서는 듣지 않는다. (a) 비교할 때 시간을 뺀다 (b) TASKS.md로 남긴다. 추천: a. 한 줄 수정이고 쌓인 묶음 중 일부의 원인이다.
3. **되풀이된 실수가 아닌 묶음의 상태**: adopt-root-package 4묶음(패치 적용 전·충돌 표시가 남은 채 돌린 verify)과 review-unify/auto-range(세 작업의 원인이 모두 다름). (a) `task-only`와 원인 (b) `already-enforced --by` 그 테스트 (c) open으로 둠. 추천: a. 막는 검사가 따로 없는데 있다고 적지 않는다.
4. **root-test-scripts 10줄**: 고침이 아직 main에 없다. 앞 작업(T-014)의 검토에서 "머지 전에는 resolved로 적지 않는다"고 정했다. (a) `proposed`로 적고 머지 뒤 resolved (b) 지금 resolved (c) open으로 둠. 추천: a.
