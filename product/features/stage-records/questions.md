# stage-records 결정 질문 (T-025)

배경: `/pmx-status`와 "이어서 해줘"는 `scripts/lib/status.mjs`가 기록(TASKS.md, progress.md의 날짜 줄, `.pmaster/state/red.json`, `.pmaster/evidence/<feature>/<run>/result.json`, git)을 읽어 작업 단계를 계산한다(ADR 0006: 단계마다의 상태 파일 대신 기존 기록에서 계산하기로 함, 자율 작업이 정함). 지금 브랜치가 작업 브랜치가 아니면(재시작 뒤 main 등) `elsewhere()`가 로컬 브랜치 중 이름에 `T-…`가 있는 것을 최근 커밋 순으로 최대 30개 훑어, 그 브랜치의 TASKS.md에서 그 작업이 In Progress인지 본다(브랜치마다 git 호출 2번). T-017 검토가 아래 대안을 남겼다. 사람의 말: "전부다 진행해. 검토 1".

## Q1 (④) 단계를 바꾸는 도구가 작업 번호를 단 구조 기록을 쓰고 단계는 그것만 읽을까

- A (추천): 하지 않는다. ADR 0006이 고른 "기존 기록에서 계산"을 유지. 이유: progress.md 줄(승인·task·판정·review)은 모델이 쓰고 커밋되어 브랜치·worktree·clone을 따라가며 사람이 읽는다. `.pmaster/state/`의 구조 기록은 커밋되지 않아 다른 worktree(자율 작업, pmx-session)·clone에서는 없고, 지우면 단계를 잃으며 기존 기록과 어긋날 수 있다(ADR 0006이 버린 선택지 2와 같음). 모든 쓰는 곳(verify, scripts/review, 판정, Stop hook, pmx-run 시작)을 바꾸는 큰 변경이다.
- B: 한다. `.pmaster/state/records/<task>.jsonl`에 도구가 이벤트를 쓰고 status.mjs는 그것만 읽는다. 모델이 쓰던 줄(승인·판정)도 `scripts/pmx-status record …` 명령으로 쓰게 바꾼다.

## Q2 (⑤) 진행 중 작업과 그 브랜치를 기록으로 남겨 브랜치 훑기(추측)를 뺄까

- A (추천): 한다. 매 입력마다 이미 도는 UserPromptSubmit hook(`stage-line.mjs`)이, In Progress 작업(번호 있음)이 있고 지금 브랜치가 base·main·dev가 아니면 `.pmaster/state/active-task.json`(`{ id, branch, feature }`)에 적는다(내용이 같으면 쓰지 않음). `elsewhere()`는 이 기록 하나만 보고, 그 브랜치가 있고 base에 들어가지 않았으며 그 브랜치의 TASKS.md에 그 작업이 In Progress이고 지금·base의 TASKS.md가 완료로 적지 않았을 때만 "브랜치 옮기기"를 보인다. 30개 훑기와 브랜치 이름 규칙(`T-…` 포함, `auto/` 제외)을 뺀다. land는 바꾸지 않는다(검사로 낡은 기록은 무시됨). pmx-run 1절에 새 손일은 없다(hook이 씀). 이 기능 전에 시작해 기록이 없는 작업은 그 브랜치에서 한 번 입력하면 기록된다.
- B: 같은 기록을 쓰되 기록이 없으면 예전 훑기로 돌아간다(호환은 좋지만 추측 코드가 남음).
- C: pmx-run 1절에서 모델이 `scripts/pmx-status start <id>`를 부르고 land가 지운다(T-017 원안. 모델이 잊으면 기록 없음).
- D: 하지 않는다.

## Q3 (⑥) "이어서 해줘" 말 고르기를 hook에서 빼고 pmx-run Resume이 늘 `scripts/pmx-status resume`을 부르게 할까

- A (추천): 하지 않는다. hook은 모델 없이 정해진 안내를 넣고(ADR 0005의 취지), 세 언어 말 목록은 이미 테스트로 묶여 있다. 빼면 모델이 pmx-run을 불러 명령을 한 번 더 실행해야 하고, 테스트 수가 줄어 verify의 테스트 수 비교에 걸린다. hook이 못 알아들은 말은 이미 pmx-run Resume 절이 `scripts/pmx-status resume`으로 받는다.
- B: 뺀다(말 목록 관리가 사라짐).

## Q4 (T-013 ④) 같은 실패 횟수 기록을 보호된 `.pmaster/state/runs/<feature>/<run>.json`으로 옮기고 증거 보호 규칙·실행 폴더 이름 검사·보관 개수 연결을 뺄까

이 선택은 사람이 2026-12-16 확인한 ADR 0004(증거에서 셈)를 바꾼다. TASKS.md는 "사람 확인 필요"라고 적었다.

- A (추천): 이번에 하지 않고, 사람 확인이 필요한 작업으로 TASKS.md에 남긴다. 이유: 사람이 확인한 결정을 사람 없이 바꾸지 않는다(작업 줄이 사람 확인을 요구). guard의 증거 보호와 STOP 횟수는 안전장치라 되돌리기 어렵고, 지금 규칙은 동작한다.
- B: 이번에 바꾸고 새 ADR에 "사람 검토 전"이라 적는다.
