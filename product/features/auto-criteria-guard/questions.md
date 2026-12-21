# auto-criteria-guard 결정 질문 (T-046)

배경: 자율 작업 리더는 기준·실패 테스트 커밋 뒤 `product/features/*/acceptance.json`을 고치면 안 된다. 지금은 실행기(`scripts/lib/auto/main.mjs` criteriaFacts)가 리더가 끝난 뒤에야 "acceptance criteria changed after plan approval"로 돌려보내 한 바퀴(20~35분)를 버린다. 이번 작업은 guard(`scripts/lib/guard.mjs`, PreToolUse hook)가 Edit·Write 순간에 막게 한다. Bash 쓰기는 guard가 다 읽지 못하므로 실행기 판정은 그대로 둔다(TASKS.md T-046).

"승인본"의 정의는 실행기와 같게 둔다: 작업 브랜치(`merge-base(refs/remotes/origin/main, HEAD)..HEAD`)에서 그 파일을 처음 바꾼 커밋 가운데 항목이 하나 이상 읽히는 첫 커밋의 내용, 그리고 main에 있던 항목은 main 값. 커밋 전(초안)·새 파일은 자유롭게 쓴다.

## Q1. 승인본과 같아지는 쓰기는 허락할까?

리더가 Bash로 실수로 바꾼 뒤 실행기가 승인 원문과 함께 돌려보내면, Write로 승인본을 되돌려 놓아야 한다.
- (a, 추천) 결과(JSON으로 읽은 값)가 승인본과 같으면 허락, 다르면 막음. Edit는 지금 파일에 old→new를 적용해 결과를 계산. 계산 못 하면 막음.
- (b) 승인된 파일은 모든 쓰기를 막고, 막는 글에 `git checkout <커밋> -- <파일>`로 되돌리라고 적음.

## Q2. 기준 브랜치(`refs/remotes/origin/main`)가 없거나 git이 실패하면?

- (a, 추천) 막지 않음: 이 막기는 시간 절약용이고 실행기 판정이 그대로 남음. 잘못 막으면 작업 전체가 멈춤.
- (b) 막음(guard의 평소 "모르면 막기").

## Q3. 브랜치에서 아직 커밋하지 않은 파일인데 main에 있던 항목을 바꾸거나 빼는 쓰기는?

버그 작업은 main에 있는 기능의 acceptance.json에 재현 항목을 더한다.
- (a, 추천) 막음: main 항목이 main 값 그대로 결과에 있어야 함(실행기 규칙과 같음). 새 항목 더하기는 허락.
- (b) 이번 범위 밖(실행기만 봄).

## Q4. 어느 세션에 적용할까?

- (a, 추천) `PMX_AUTO_RUN`이 있는 모든 세션(리더·검토자·decide). Bash로 바꿀 수 없는 hook 환경이고, 같은 줄 568의 git 설정 막기와 같은 기준. 실행기 조상 확인(허락용 grant)은 쓰지 않음: 막는 규칙이라 필요 없음.
- (b) 리더(`PMX_AUTO_ROLE=leader`)만.
평소 사람 세션은 지금처럼(verify가 막고 사람이 리뷰에서 승인).

## Q5. 결과를 계산할 수 없는 도구(NotebookEdit, MCP 쓰기·지우기·이름 바꾸기)로 승인된 파일을 건드리면?

- (a, 추천) 막음.
- (b) 허락하고 실행기에 맡김.

## Q6. 막는 글에 무엇을 적을까?

- (추천) 영어(리더 모델만 읽음): 어느 파일이 어느 커밋에서 승인됐는지, 자율 작업은 승인된 기준을 바꾸지 않으며 실행기가 돌려보낸다는 것, 테스트를 기준에 맞추라는 것, 항목이 틀렸거나 맞출 수 없으면 `BLOCKED: <항목과 이유>`로 멈추라는 것, 되돌리려면 승인본과 같은 내용을 쓰거나 `git checkout <커밋> -- <파일>`.
