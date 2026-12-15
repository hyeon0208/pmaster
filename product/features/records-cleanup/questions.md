# records-cleanup 결정 질문 (자율 작업)

배경: `product/features/records-cleanup/intent.md`(사람 승인 2026-12-14). pmaster는 Node 스크립트와 Claude Code hook으로 된 개발 작업 도구다. 이번 작업은 ① `.pmaster/evidence/`(검사 증거)를 기능마다 최근 5개+마지막 통과·30일로 정리 ② 해결된 실수 기록 90일 뒤 정리 ③ 상태 파일 `.pmaster/state/docs-read/`(읽은 문서)와 `.pmaster/state/attempts.json`(같은 실패 연속 횟수)을 없애고 같은 안전장치를 다른 근거로 유지 ④ 남는 상태 파일 원자적 쓰기·잠금 ⑤ `docs/documents.md` 3개 언어 가이드.

## Q1. 같은 실패 연속 횟수를 어디서 셀까

intent는 "verify가 실수 기록(`.pmaster/mistakes.jsonl`)에 적는 실패에서 센다"고 했다. 그런데 실수 기록은 일부러 다음 경우에 줄을 쓰지 않는다: 새 기준의 red 단계(실패가 정상), In Progress 작업이 하나가 아닐 때, 판정자·CI(분리된 HEAD). 지금 테스트는 이 경우에도 같은 실패 3번이면 STOP이 나와야 하고, red 단계 첫 실행 뒤 실수 기록이 0줄이어야 한다고 확인한다.

- A (추천): verify가 실행마다 남기는 증거 `.pmaster/evidence/<기능>/<실행>/result.json`(실패 서명, 판정, 통과 항목 수, 브랜치·merge-base가 이미/새로 들어 있음)을 최근 것부터 거슬러 세어 "연달아 몇 번"을 계산한다. 새 파일 없음, 동시 실행에도 각 실행이 자기 폴더에 써서 횟수가 사라지지 않음. 증거 정리는 최근 max(5, maxSameFailure)개를 남겨 셀 수 있게 한다. intent 문구("실수 기록")와는 다르다.
- B: 실수 기록에 연속 횟수 칸과 "실행" 줄을 더한다. red 단계·작업 없음에서도 줄을 써야 해서 지금 테스트(red 단계 0줄)와 실수 기록의 뜻(진짜 실수만)이 바뀐다. 판정자·CI에서는 세지 못한다.
- C: 지금처럼 파일. intent에 어긋남.

## Q2. 읽은 문서 판단을 대화 기록으로 할 때의 세부

hook 입력의 `transcript_path`(JSONL)에서 Read 결과(`toolUseResult.file`: 경로, 내용, 시작 줄, 줄 수, 전체 줄 수)를 읽어 문서의 줄을 다시 맞춰 보고, 지금 파일과 모든 줄이 같으면 "읽음"이다. 마지막 `compact_boundary` 뒤의 기록만 센다(대화 요약 뒤 다시 읽기). 에이전트 자신의 Write(전체 내용)와 Edit(바꾼 문자열을 아는 내용에 적용)도 아는 내용으로 친다. 하위 에이전트는 `<세션>/subagents/agent-<id>.jsonl`만 본다.

- 2-1. 대화 기록 파일을 찾을 수 없거나 읽지 못할 때: A (추천) 막지 않는다(지금도 "hook 오류는 작업을 막지 않는다", 판단 근거가 없는 상황) / B 막는다(하위 에이전트가 기록을 못 찾으면 영영 못 고침).
- 2-2. Edit 전에 문서를 일부만 읽었으면: A (추천) 읽지 않은 것으로 돌린다(다시 전체를 읽어야 함, 더 엄격) / B 읽은 줄 범위를 그대로 옮긴다(지금 동작, 구현이 복잡).

## Q3. 해결된 실수 기록 90일 정리의 대상과 시점

- A (추천): 상태가 `resolved`·`already-enforced`이고 `resolvedAt`이 90일 지난 줄만, 실수 기록을 쓸 때마다(같은 잠금 안에서) 지운다. `task-only`·`proposed`·`open`은 그대로.
- B: `task-only`도 90일 뒤 지운다.

## Q4. 가이드에 빠진 문서를 검사로 잡을까 (intent에 "(추정)")

- A (추천): `npm run check:docs`가 `scripts/` 안 코드에 나오는 `.pmaster/state/<이름>`·`.pmaster/<이름>` 파일 이름을 모아, `docs/documents.md`에 없는 이름이 있으면 실패. 상태 파일이 새로 생길 때 가이드가 따라가게 한다. 가이드가 없는 프로젝트에서는 건너뛴다.
- B: 검사 없이 문서만.

## Q5. 새 프로젝트에도 가이드를 복사할까

`docs/how-it-works*.md`는 새 프로젝트에 복사되고 그 "문서" 표가 가이드로 연결된다.

- A (추천): `docs/documents.md`와 `docsLanguage` 번역본을 how-it-works처럼 복사한다(연결이 깨지지 않게). 가이드는 pmaster 저장소에만 있는 파일(`docs/topics/autonomous-work.md` 등)을 "pmaster 저장소만"으로 표시한다.
- B: pmaster 저장소에만 두고, 새 프로젝트의 how-it-works는 GitHub 주소로 연결.

## Q6. 증거 폴더 이름

지금 실행 폴더 이름은 초 단위(`20261215-134939`)라 같은 초에 두 verify가 돌면 같은 폴더에 섞인다(성공 기준 3).

- A (추천): `YYYYMMDD-HHMMSS-mmm-<임의 4자>`로 바꾼다. 이름순 = 시간순은 그대로.
- B: 그대로 두고 잠금으로 한 번에 하나만 돌게 한다(느려짐).
