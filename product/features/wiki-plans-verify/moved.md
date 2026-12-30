# 옮긴 기록(wiki-plans-verify)

원본(`product/features/`의 36개 파일, 커밋 4c45bbb2)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 검사의 제한(1200초에서 40분), 글 안의 테스트를 세던 것, `scripts/prove-check`가 멈춘 명령을 끊지 못하던 것, 숫자를 지우던 서명.
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)만 적힌 것은 이미 거기에 있어 다시 쓰지 않았다.
- `prove-check-flaky`에는 기획서가 없었다. 남는 `progress.md`에서 배운 것만 `docs/wiki/lessons/verify.md`에 옮겼다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `count-in-strings/intent.md` | 1-5 | 제목, 계기 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `count-in-strings/intent.md` | 6-12 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/test-counting.md`의 "코드, 글, 주석 나누기" |
| `count-in-strings/intent.md` | 13-18 | 읽는 법, Kotlin의 겹친 주석, 바꾸지 않은 세는 규칙 | `docs/wiki/architecture/test-counting.md`의 "코드, 글, 주석 나누기" |
| `count-in-strings/intent.md` | 19-23 | 잘못 센 세 파일 | `docs/wiki/lessons/verify.md`의 "겪은 일". 파일별 수는 옮기지 않음: 고쳤고 `scripts/test/fixtures/test-count-samples.json`의 예가 지킴 |
| `count-in-strings/intent.md` | 24-28 | 범위 밖 둘 | 옮기지 않음: 둘 다 고침(`scripts/lib/verify/source-text.mjs`, `scripts/lib/audit/audit.mjs`가 함께 씀) |
| `count-in-strings/intent.md` | 29-32 | 용어 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `count-in-strings/intent.md` | 33-40 | 결정표 | `docs/wiki/decisions/verify.md`의 "테스트와 단언 세기" |
| `count-in-strings/intent.md` | 41-46 | 닫히지 않은 글, `:` 뒤의 `//`, 정규식과 나눗셈 | `docs/wiki/architecture/test-counting.md`의 "코드, 글, 주석 나누기" |
| `count-in-strings/intent.md` | 47-50 | 알려진 한계 | `docs/wiki/architecture/test-counting.md`의 "한계"(종류만). 정확한 꼴은 옮기지 않음: 남은 빈틈의 꼴은 적지 않음 |
| `count-in-strings/intent.md` | 51-52 | 예를 fixture에 두는 까닭 | `docs/wiki/architecture/test-counting.md`의 "고칠 때" |
| `count-in-strings/intent.md` | 53-56 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `count-in-strings/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `count-in-strings/cross-review.md` | 21-24 | 정규식 규칙, main의 옛 세기 | `docs/wiki/architecture/test-counting.md`의 "코드, 글, 주석 나누기"와 "고칠 때" |
| `count-in-strings/cross-review.md` | 25-25 | 살아 있는 테스트 파일에 기대지 않기 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `count-in-strings/cross-review.md` | 26-28 | 따옴표의 범위, `:` 뒤 예외, 두 언어의 예 | `docs/wiki/architecture/test-counting.md`의 "코드, 글, 주석 나누기" |
| `count-in-strings/cross-review.md` | 29-29 | 글로 감싸는 틈 | 옮기지 않음: 고침(`product/features/tests-in-strings/acceptance.json`) |
| `count-in-strings/cross-review.md` | 30-31 | 실행기가 보고한 수를 견주는 대안 | `docs/wiki/decisions/verify.md`의 "테스트와 단언 세기" |
| `tests-in-strings/intent.md` | 1-5 | 제목, 계기 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `tests-in-strings/intent.md` | 6-13 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/test-counting.md` |
| `tests-in-strings/intent.md` | 14-17 | 읽기 함수를 옮김, 테스트 수를 두 가지로 셈 | `docs/wiki/architecture/test-counting.md`의 "견주는 법"과 "코드, 글, 주석 나누기" |
| `tests-in-strings/intent.md` | 18-20 | audit이 세고 읽는 법 | `docs/wiki/architecture/test-counting.md`의 "견주는 법" |
| `tests-in-strings/intent.md` | 21-26 | 왜, 잰 수 | `docs/wiki/lessons/verify.md`의 "겪은 일"과 "잰 수". audit이 모르던 꼴은 옮기지 않음: 고쳤고 `scripts/test/audit-run.test.mjs`가 지킴 |
| `tests-in-strings/intent.md` | 27-32 | 범위 밖 | `docs/wiki/architecture/test-counting.md`의 "한계"(종류만) |
| `tests-in-strings/intent.md` | 33-36 | 용어 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `tests-in-strings/intent.md` | 37-45 | 결정표 | `docs/wiki/decisions/verify.md`의 "테스트와 단언 세기", `docs/wiki/architecture/test-counting.md`의 "견주는 법" |
| `tests-in-strings/intent.md` | 46-49 | 정규식 안의 모양 | `docs/wiki/architecture/test-counting.md`의 "코드, 글, 주석 나누기" |
| `tests-in-strings/intent.md` | 50-51 | Kotlin 확인, 알려진 한계 | `docs/wiki/architecture/test-counting.md`의 "한계"(종류만) |
| `tests-in-strings/intent.md` | 52-54 | 링크로 바뀐 파일, 예의 자리 | `docs/wiki/architecture/test-counting.md`의 "견주는 법"과 "고칠 때" |
| `tests-in-strings/intent.md` | 55-58 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `tests-in-strings/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `tests-in-strings/cross-review.md` | 21-24 | 전의 세기도 견줌, 이름 변경·링크·종료 코드 2 | `docs/wiki/architecture/test-counting.md`의 "견주는 법" |
| `tests-in-strings/cross-review.md` | 25-25 | 줄마다 세기를 지키는 예 | 옮기지 않음: 시험에 있음(`scripts/test/audit-run.test.mjs`) |
| `tests-in-strings/cross-review.md` | 26-26 | 수만 견줌 | `docs/wiki/architecture/test-counting.md`의 "한계" |
| `tests-in-strings/cross-review.md` | 27-27 | CHANGELOG | 옮기지 않음: 했음(`product/features/tests-in-strings/progress.md`) |
| `tests-in-strings/cross-review.md` | 28-29 | TypeScript 파서 | `docs/wiki/decisions/verify.md`의 "테스트와 단언 세기" |
| `exact-base-ref/intent.md` | 1-5 | 제목, 계기 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `exact-base-ref/intent.md` | 6-13 | 무엇·누구 | `docs/wiki/architecture/comparison-base.md`의 첫 문단 |
| `exact-base-ref/intent.md` | 14-17 | 실행기가 main을 읽는 법 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "main 읽기"(이미 있음), `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `exact-base-ref/intent.md` | 18-19 | `--base`, judge | `docs/wiki/architecture/comparison-base.md`의 "`--base <이름>`을 읽는 법" |
| `exact-base-ref/intent.md` | 20-21 | 리뷰와 세션 열기의 기준 | `docs/wiki/architecture/comparison-base.md`의 첫 문단과 "기준을 찾지 못했을 때" |
| `exact-base-ref/intent.md` | 22-31 | 이름 읽는 순서 | `docs/wiki/architecture/comparison-base.md`의 "`--base <이름>`을 읽는 법" |
| `exact-base-ref/intent.md` | 32-38 | 짧은 이름으로 생긴 일 | `docs/wiki/lessons/verify.md`의 "겪은 일". 나머지 꼴은 옮기지 않음: 고쳤고 `scripts/test/exact-base-ref.test.mjs`가 지킴 |
| `exact-base-ref/intent.md` | 39-42 | 리더가 도는 동안 옮긴 ref, 로컬 main | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것"과 "한계" |
| `exact-base-ref/intent.md` | 43-43 | `git replace` | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것"(뒤에 고침) |
| `exact-base-ref/intent.md` | 44-44 | judge가 받은 뒤처진 로컬 main | `docs/wiki/architecture/comparison-base.md`의 "한계" |
| `exact-base-ref/intent.md` | 45-45 | `prove-check --base`, PR 제목 | `docs/wiki/architecture/comparison-base.md`의 "`--base <이름>`을 읽는 법". PR 제목과 스킬의 안내는 옮기지 않음: 견주는 범위를 정하지 않음 |
| `exact-base-ref/intent.md` | 46-46 | 태그 만들기를 guard로 막기 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `exact-base-ref/intent.md` | 47-48 | 갈라졌을 때, 머지 순서 안내 | `docs/wiki/architecture/comparison-base.md`의 "고르는 차례". `pmx-session results`가 로컬 이름을 쓰는 것은 옮기지 않음: 사람이 로컬에 합치는 명령이라 바꾸지 않은 것 |
| `exact-base-ref/intent.md` | 49-50 | CI의 요약 단계 | `docs/wiki/architecture/comparison-base.md`의 "한계" |
| `exact-base-ref/intent.md` | 51-54 | 용어 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `exact-base-ref/intent.md` | 55-65 | 결정표 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나". 실행기의 fetch는 `docs/wiki/architecture/autonomous-merge-gate.md`의 "main 읽기" |
| `exact-base-ref/intent.md` | 66-68 | 보여 주는 이름 | `docs/wiki/architecture/comparison-base.md`의 "`--base <이름>`을 읽는 법" |
| `exact-base-ref/intent.md` | 69-70 | judge.md의 명령을 돌려 확인 | 옮기지 않음: 시험에 있음(`scripts/test/exact-base-ref.test.mjs`) |
| `exact-base-ref/intent.md` | 71-73 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `exact-base-ref/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `exact-base-ref/cross-review.md` | 19-21 | 검사 중 움직이는 ref | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `exact-base-ref/cross-review.md` | 22-22 | 충돌 안내의 이름 | `docs/wiki/architecture/autonomous-merge-gate.md`(이미 있음) |
| `exact-base-ref/cross-review.md` | 23-23 | judge의 뒤처진 로컬 main | `docs/wiki/architecture/comparison-base.md`의 "한계" |
| `exact-base-ref/cross-review.md` | 24-25 | 읽는 순서, dev와 기준이 없을 때 | `docs/wiki/architecture/comparison-base.md` |
| `exact-base-ref/cross-review.md` | 26-26 | 남는 짧은 이름 | `docs/wiki/architecture/comparison-base.md`의 "한계"와 "`--base <이름>`을 읽는 법" |
| `exact-base-ref/cross-review.md` | 27-27 | 회귀 확인 표시 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `exact-test-names/intent.md` | 1-10 | 제목, 무엇·누구, 성공 기준 | `docs/wiki/architecture/test-reports.md` |
| `exact-test-names/intent.md` | 11-15 | 보고서를 받는 곳 | `docs/wiki/architecture/test-reports.md`의 "흐름", `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `exact-test-names/intent.md` | 16-18 | node, vitest, Playwright, Gradle | `docs/wiki/architecture/test-reports.md`의 도구 표. 완료 기준의 수는 옮기지 않음: 그때 센 수 |
| `exact-test-names/intent.md` | 19-20 | 서명 | `docs/wiki/architecture/test-reports.md`의 "규칙", `docs/adr/0064` |
| `exact-test-names/intent.md` | 21-22 | 믿지 않는 내용, 원본 지우기 | `docs/wiki/architecture/test-reports.md`의 "규칙" |
| `exact-test-names/intent.md` | 23-24 | TAP | `docs/wiki/architecture/test-reports.md`의 도구 표 |
| `exact-test-names/intent.md` | 25-27 | 되돌리기 어려운 결정을 가리킴 | `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `exact-test-names/intent.md` | 28-33 | 무엇 1~4 | `docs/wiki/architecture/test-reports.md`의 "흐름"과 "규칙" |
| `exact-test-names/intent.md` | 34-34 | 실수 기록의 중복 | `docs/wiki/architecture/verify.md`의 "실수 기록에 넣는 것", `docs/wiki/architecture/test-reports.md`의 "모르는 것과 한계" |
| `exact-test-names/intent.md` | 35-36 | CI의 네 부분, 템플릿 설정 | `docs/wiki/architecture/test-reports.md`의 도구 표 |
| `exact-test-names/intent.md` | 37-38 | 고칠 문서 | 옮기지 않음: 했음(`docs/adr/0064`, `docs/pmaster/how-it-works.md`) |
| `exact-test-names/intent.md` | 39-40 | 판정은 그대로 | `docs/wiki/architecture/test-reports.md`의 "규칙" |
| `exact-test-names/intent.md` | 41-44 | 왜 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/adr/0064` |
| `exact-test-names/intent.md` | 45-51 | 범위 밖 | `docs/wiki/architecture/test-reports.md`의 도구 표와 "모르는 것과 한계" |
| `exact-test-names/intent.md` | 52-52 | 옛 실수 기록 | `docs/adr/0064`의 결과 |
| `exact-test-names/intent.md` | 53-54 | red 확인 | `docs/wiki/architecture/test-reports.md`의 "규칙" |
| `exact-test-names/intent.md` | 55-60 | 용어 | `docs/wiki/architecture/test-reports.md`의 첫 문단 |
| `exact-test-names/intent.md` | 61-64 | 결정 | 옮기지 않음: 아래 절이나 다른 파일을 가리키는 말, "없음" |
| `exact-test-names/intent.md` | 65-69 | 보고서에 실패가 없을 때, 크기 제한 | `docs/wiki/architecture/test-reports.md`의 "규칙" |
| `exact-test-names/intent.md` | 70-72 | 되돌리기 어려운 결정 | `docs/wiki/decisions/verify.md`의 "판정과 세기", `docs/adr/0064` |
| `exact-test-names/cross-review.md` | 1-15 | 자리 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `exact-test-names/cross-review.md` | 16-33 | Codex 구독의 의견 원문 | 옮기지 않음: 아래 결정표(39-54, 60-64)에 하나씩 답이 있음 |
| `exact-test-names/cross-review.md` | 34-40 | 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `exact-test-names/cross-review.md` | 41-42 | 여러 실패의 서명, Gradle | `docs/wiki/architecture/test-reports.md`의 "규칙"과 "모르는 것과 한계" |
| `exact-test-names/cross-review.md` | 43-43 | 실제 도구로 확인 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때". 돌린 결과는 남는 `product/features/exact-test-names/progress.md` |
| `exact-test-names/cross-review.md` | 44-44 | 원인을 모르는 파일 | `docs/wiki/architecture/test-reports.md`의 "규칙" |
| `exact-test-names/cross-review.md` | 45-45 | 중복 제거는 파일까지 | `docs/wiki/architecture/test-reports.md`의 "모르는 것과 한계" |
| `exact-test-names/cross-review.md` | 46-51 | 알림, 줄바꿈, 믿지 않는 파일, 원본, 종료 코드, 경로와 길이 | `docs/wiki/architecture/test-reports.md`의 "규칙" |
| `exact-test-names/cross-review.md` | 52-53 | 약한 기준을 고침 | 옮기지 않음: 완료 기준에 있음(`product/features/exact-test-names/acceptance.json`) |
| `exact-test-names/cross-review.md` | 54-55 | 숫자를 남김 | `docs/wiki/architecture/test-reports.md`의 "규칙", `docs/adr/0064` |
| `exact-test-names/cross-review.md` | 56-59 | 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `exact-test-names/cross-review.md` | 60-64 | 차례로 하기, 공개 약속의 범위 | `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `failure-signature/intent.md` | 1-10 | 제목, 계기, 성공 기준 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `failure-signature/intent.md` | 11-13 | 10건이 하나로 묶임 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `failure-signature/intent.md` | 14-16 | 고르는 차례, 걸린 시간, 두 번 적힘 | `docs/wiki/architecture/test-reports.md`의 "규칙", `docs/wiki/architecture/verify.md`의 "실수 기록에 넣는 것", `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `failure-signature/intent.md` | 17-17 | STOP을 세는 규칙 | `docs/adr/0004`의 결과 |
| `failure-signature/intent.md` | 18-31 | 23묶음의 원인과 상태 | `docs/wiki/lessons/verify.md`의 "검사를 고칠 때"(적는 법). 묶음마다의 원인은 옮기지 않음: 그때 한 번의 정리이고 id별 기록이 남는 `product/features/failure-signature/progress.md`에 있음 |
| `failure-signature/intent.md` | 32-35 | 왜 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `failure-signature/intent.md` | 36-40 | 범위 밖 | 옮기지 않음: 빈 서명은 고침(`docs/adr/0016`), 10줄 정리는 끝남(TASKS.md T-040), 한 작업에서만 난 줄은 그때의 범위 |
| `failure-signature/intent.md` | 41-42 | 완료 기준의 서명이 테스트 이름인 것 | `docs/adr/0064` |
| `failure-signature/intent.md` | 43-46 | 용어 | `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기" |
| `failure-signature/intent.md` | 47-50 | 결정 | 옮기지 않음: 아래 절이나 다른 파일을 가리키는 말, "없음" |
| `failure-signature/intent.md` | 51-53 | 머지 전에는 resolved로 적지 않음 | `docs/wiki/lessons/verify.md`의 "검사를 고칠 때" |
| `failure-signature/intent.md` | 54-55 | prove-check를 쓰지 않음 | `docs/wiki/lessons/verify.md`의 "검사를 고칠 때" |
| `failure-signature/intent.md` | 56-58 | 기록을 되돌리는 법 | `docs/wiki/lessons/verify.md`의 "검사를 고칠 때" |
| `failure-signature/questions.md` | 1-4 | 배경 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기" |
| `failure-signature/questions.md` | 5-6 | 질문 1, 2 | `docs/wiki/lessons/verify.md`의 "잰 수", `docs/wiki/architecture/verify.md`의 "실수 기록에 넣는 것" |
| `failure-signature/questions.md` | 7-8 | 질문 3, 4 | `docs/wiki/lessons/verify.md`의 "검사를 고칠 때" |
| `failure-signature/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `failure-signature/cross-review.md` | 19-22 | 실패한 줄을 먼저, 걸린 시간 | `docs/wiki/architecture/test-reports.md`의 "규칙", `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `failure-signature/cross-review.md` | 23-25 | 기준과 확인 방법 | 옮기지 않음: 완료 기준에 있음(`product/features/failure-signature/acceptance.json`) |
| `failure-signature/cross-review.md` | 26-26 | `NODE_TEST_CONTEXT` | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `failure-signature/cross-review.md` | 27-27 | 기록 복구 | `docs/wiki/lessons/verify.md`의 "검사를 고칠 때" |
| `failure-signature/cross-review.md` | 28-29 | 빈 서명 | `docs/adr/0016`(뒤에 고침) |
| `no-output-failure/intent.md` | 1-9 | 제목, 무엇·누구, 성공 기준 | `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기" |
| `no-output-failure/intent.md` | 10-18 | 결정표: 정의, 횟수, 기록, 보고, 이유 | `docs/adr/0016`, `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기"와 "실수 기록에 넣는 것" |
| `no-output-failure/intent.md` | 19-20 | 출력을 삼키는 명령을 막지 않음, 행의 종류 | `docs/adr/0016`, `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `no-output-failure/intent.md` | 21-22 | adopt-root-package의 기준 5개 | `docs/wiki/decisions/verify.md`의 "아직 정하지 않은 것"(T-057) |
| `no-output-failure/intent.md` | 23-25 | 가리키는 말 | 옮기지 않음: 아래 절이나 다른 파일을 가리키는 말, "없음" |
| `no-output-failure/intent.md` | 26-29 | 고칠 코드와 문서 | 옮기지 않음: 했음(`scripts/lib/verify/signature.mjs`의 `failureOf`, `docs/adr/0016`) |
| `no-output-failure/intent.md` | 30-33 | 왜 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/adr/0016` |
| `no-output-failure/intent.md` | 34-39 | 범위 밖 | `docs/adr/0016`, `docs/adr/0064`(고르는 규칙은 뒤에 바뀜) |
| `no-output-failure/intent.md` | 40-43 | 용어 | `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기" |
| `no-output-failure/intent.md` | 44-47 | 결정 | 옮기지 않음: 아래 절이나 다른 파일을 가리키는 말, "없음" |
| `no-output-failure/intent.md` | 48-51 | 판정은 그대로, 옛 횟수 | `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기", `docs/adr/0016`의 결과 |
| `no-output-failure/intent.md` | 52-53 | `: no output`으로 끝나는 줄 | 옮기지 않음: 코드에 있음: 상한은 글이 아니라 그 실행의 실패가 조용한지로 정함(`scripts/lib/verify/main.mjs`의 `silentSigs`) |
| `no-output-failure/intent.md` | 54-56 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `no-output-failure/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `no-output-failure/cross-review.md` | 19-23 | 계획의 빠진 절, 종료 코드, 안내 글 | `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기" |
| `no-output-failure/cross-review.md` | 24-24 | 기록이 켜졌는지 함께 확인 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `no-output-failure/cross-review.md` | 25-26 | 종류마다 같은 규칙, 두 배 | `docs/adr/0016`, `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `no-output-failure/cross-review.md` | 27-28 | 기존 기준 5개 | `docs/wiki/decisions/verify.md`의 "아직 정하지 않은 것" |
| `one-base-rule/intent.md` | 1-9 | 무엇·누구 | `docs/wiki/architecture/comparison-base.md`의 첫 문단 |
| `one-base-rule/intent.md` | 10-13 | 규칙 하나, 전체 이름, 갈라졌을 때 | `docs/wiki/architecture/comparison-base.md`의 "고르는 차례" |
| `one-base-rule/intent.md` | 14-15 | guard가 막는 것 | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것" |
| `one-base-rule/intent.md` | 16-17 | status가 다르게 말한 때 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/architecture/comparison-base.md`의 "고르는 차례" |
| `one-base-rule/intent.md` | 18-19 | 추적 ref가 움직이는 길 | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것"(종류만). 확인한 명령의 목록은 옮기지 않음: 고쳤고 `scripts/lib/guard.mjs`의 `movesTracking`, `GIT_RISKY`, `checkGit`에 있음 |
| `one-base-rule/intent.md` | 20-21 | 로컬 main을 옮기는 길 | `docs/wiki/architecture/comparison-base.md`의 "한계" |
| `one-base-rule/intent.md` | 22-22 | guard가 읽지 못하는 것 | `docs/wiki/architecture/guard-commands.md`의 "읽지 못하는 것"(이미 있음), `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것"(`git replace`) |
| `one-base-rule/intent.md` | 23-24 | 리뷰와 실행기의 이름 | 옮기지 않음: 고침(`product/features/exact-base-ref/acceptance.json`) |
| `one-base-rule/intent.md` | 25-30 | 용어, 결정 | 옮기지 않음: 아래 절이나 다른 파일을 가리키는 말, "없음" |
| `one-base-rule/intent.md` | 31-34 | 임시 저장소도 막음 | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것" |
| `one-base-rule/intent.md` | 35-37 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `one-base-rule/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/comparison-base.md` |
| `one-base-rule/questions.md` | 5-8 | 질문 1 하나로 할 규칙 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `one-base-rule/questions.md` | 9-13 | 질문 2 가리는 이름 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `one-base-rule/questions.md` | 14-18 | 질문 3 막을 명령 | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것", `docs/wiki/decisions/verify.md`. 명령마다의 목록은 옮기지 않음: `scripts/lib/guard.mjs`의 `movesTracking`, `GIT_RISKY`, `checkGit`에 있음 |
| `one-base-rule/questions.md` | 19-22 | 질문 4 로컬 main | `docs/wiki/decisions/verify.md`의 "무엇과 견주나", `docs/wiki/architecture/comparison-base.md`의 "한계" |
| `one-base-rule/questions.md` | 23-29 | 질문 5 완료 기준 | 옮기지 않음: 완료 기준에 있음(`product/features/one-base-rule/acceptance.json`) |
| `one-base-rule/questions.md` | 30-31 | 열어 두는 명령도 봄, 회귀 시험 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `one-base-rule/questions.md` | 32-36 | 질문 6 갈라졌을 때 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `one-base-rule/questions.md` | 37-41 | 정한 것 1, 2 | `docs/wiki/architecture/comparison-base.md`의 "고르는 차례", `docs/wiki/architecture/status-and-resume.md`의 "기준 브랜치"(이미 있음) |
| `one-base-rule/questions.md` | 42-44 | 정한 것 3, 4, 5 | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것"과 "한계", `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `one-base-rule/questions.md` | 45-45 | 정한 것 6 | `docs/wiki/architecture/comparison-base.md`의 "고르는 차례", `docs/wiki/decisions/verify.md` |
| `one-base-rule/questions.md` | 46-46 | 실행기의 짧은 이름 | 옮기지 않음: 고침(`product/features/exact-base-ref/acceptance.json`) |
| `one-base-rule/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `one-base-rule/cross-review.md` | 19-22 | `--short`, `ref` | `docs/wiki/architecture/comparison-base.md`의 "고르는 차례" |
| `one-base-rule/cross-review.md` | 23-23 | guard 목록에 빠진 것 | 옮기지 않음: 더했음(`scripts/lib/guard.mjs`의 `movesTracking`, `GIT_RISKY`, `checkGit`) |
| `one-base-rule/cross-review.md` | 24-25 | 과잉 차단, `GITHUB_BASE_REF` | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `one-base-rule/cross-review.md` | 26-26 | 갈라졌을 때 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `one-base-rule/cross-review.md` | 27-27 | merge-base가 HEAD이면 INCONCLUSIVE로 하기 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `verify-needs-base/intent.md` | 1-7 | 제목 | 옮기지 않음: 제목, 종류, 상태. 작업 줄은 `TASKS.md`에, 승인은 남는 `progress.md`에 있음 |
| `verify-needs-base/intent.md` | 8-14 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때" |
| `verify-needs-base/intent.md` | 15-18 | verify, 새 프로젝트, 기준 브랜치가 없음, prove-check | `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때", `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `verify-needs-base/intent.md` | 19-19 | pre-push의 진짜 커밋 | `docs/wiki/architecture/comparison-base.md`의 "기준을 지키는 것" |
| `verify-needs-base/intent.md` | 20-21 | 실행기의 push 전 검사 | `docs/wiki/architecture/autonomous-handover.md`, `docs/wiki/policy/autonomous-merge.md`(이미 있음), `docs/wiki/decisions/verify.md`의 "무엇과 견주나" 아래 |
| `verify-needs-base/intent.md` | 22-24 | 가리키는 말 | 옮기지 않음: 아래 절이나 다른 파일을 가리키는 말, "없음" |
| `verify-needs-base/intent.md` | 25-28 | 잘못된 것 1, 2 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `verify-needs-base/intent.md` | 29-31 | 잘못된 것 3, 4 | 옮기지 않음: 고침(`.githooks/pre-push`, `docs/wiki/architecture/autonomous-handover.md`) |
| `verify-needs-base/intent.md` | 32-35 | 범위 밖: 고르는 순서, `--base` | `docs/wiki/architecture/comparison-base.md`의 "`--base <이름>`을 읽는 법" |
| `verify-needs-base/intent.md` | 36-38 | 문서 검사, 상태, 리뷰 | `docs/wiki/architecture/comparison-base.md`의 첫 문단과 "기준을 찾지 못했을 때". 문서 검사도 그 표에 있음 |
| `verify-needs-base/intent.md` | 39-46 | 용어, 결정 | 옮기지 않음: "없음"과, 고칠 문서와 커밋을 나눈 계획. 했음(`product/features/verify-needs-base/progress.md`) |
| `verify-needs-base/intent.md` | 47-49 | 까닭마다 할 일 | `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때" |
| `verify-needs-base/intent.md` | 50-51 | 결정 기록을 쓰지 않음 | `docs/wiki/decisions/verify.md`(기록 없음으로 적음) |
| `verify-needs-base/intent.md` | 52-54 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `verify-needs-base/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때" |
| `verify-needs-base/questions.md` | 5-8 | Q1 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `verify-needs-base/questions.md` | 9-13 | Q2 새 프로젝트 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나", `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때" |
| `verify-needs-base/questions.md` | 14-18 | Q3 prove-check | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `verify-needs-base/questions.md` | 19-29 | Q4, Q5 push 전 검사와 규칙 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" 아래, `docs/wiki/architecture/autonomous-handover.md`(이미 있음) |
| `verify-needs-base/questions.md` | 30-33 | Q6 한 작업으로 | 옮기지 않음: 그 작업을 나누는 법. 한 작업으로 끝남 |
| `verify-needs-base/cross-review.md` | 1-13 | 자리 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `verify-needs-base/cross-review.md` | 14-32 | Codex 구독의 의견 원문 | 옮기지 않음: 아래 결정표(37-50, 56-59)에 하나씩 답이 있음 |
| `verify-needs-base/cross-review.md` | 33-38 | 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `verify-needs-base/cross-review.md` | 39-40 | `--base`의 값, 종료 코드 | `docs/wiki/architecture/comparison-base.md`의 "`--base <이름>`을 읽는 법"과 "기준을 찾지 못했을 때" |
| `verify-needs-base/cross-review.md` | 41-42 | 검사 범위, 보류 문구 | `docs/wiki/architecture/autonomous-handover.md`(이미 있음). 옛 증명 파일은 옮기지 않음: 종료 코드 2인 다른 경우와 같게 둔 것 |
| `verify-needs-base/cross-review.md` | 43-43 | gitleaks가 없을 때 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" 아래 |
| `verify-needs-base/cross-review.md` | 44-44 | `--base HEAD` | `docs/wiki/architecture/comparison-base.md`의 "`--base <이름>`을 읽는 법", `docs/wiki/decisions/verify.md` |
| `verify-needs-base/cross-review.md` | 45-46 | 커밋 없음 예외, Stop hook | `docs/wiki/architecture/comparison-base.md`의 "기준을 찾지 못했을 때" |
| `verify-needs-base/cross-review.md` | 47-48 | 사람만 바꾸는 파일의 검사, 따로 시험 | 옮기지 않음: 바꾸지 않은 것과 시험의 단계. 완료 기준에 있음(`product/features/verify-needs-base/acceptance.json`) |
| `verify-needs-base/cross-review.md` | 49-49 | `check-docs`의 기준 | 옮기지 않음: verify 안에서 돌면 verify가 통과시키지 않음 |
| `verify-needs-base/cross-review.md` | 50-51 | 어느 쪽 규칙 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" 아래 |
| `verify-needs-base/cross-review.md` | 52-59 | 두 작업으로 나누기 | 옮기지 않음: 그 작업을 나누는 법. 한 작업으로 끝남 |
| `verify-origin-base/questions.md` | 1-4 | 배경 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/architecture/comparison-base.md`의 "고르는 차례" |
| `verify-origin-base/questions.md` | 5-12 | 질문 1 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나" |
| `verify-origin-base/questions.md` | 13-21 | 질문 2, 3 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나", `docs/wiki/architecture/comparison-base.md`의 "고르는 차례" |
| `verify-origin-base/questions.md` | 22-28 | 질문 4 완료 기준 | 옮기지 않음: 완료 기준에 있음(`product/features/verify-origin-base/acceptance.json`) |
| `verify-origin-base/questions.md` | 29-36 | 정한 것 | `docs/wiki/decisions/verify.md`의 "무엇과 견주나", `docs/wiki/architecture/comparison-base.md`의 "고르는 차례" |
| `verify-origin-base/questions.md` | 37-37 | 남긴 것 둘 | 옮기지 않음: 둘 다 고침(`product/features/one-base-rule/acceptance.json`) |
| `verify-hung-check/intent.md` | 1-10 | 제목, 계기, 성공 기준 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/architecture/check-commands.md` |
| `verify-hung-check/intent.md` | 11-17 | 결정표 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나"와 "시간 초과의 판정", `docs/wiki/decisions/verify.md`의 "명령을 돌리고 끊기". 검사의 제한은 뒤에 40분으로 늘어남(`scripts/lib/verify/checks.mjs`) |
| `verify-hung-check/intent.md` | 18-24 | 무엇 1, 2 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나" |
| `verify-hung-check/intent.md` | 25-26 | 무엇 3, 4 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나"와 "시간 초과의 판정" |
| `verify-hung-check/intent.md` | 27-28 | 무엇 5, 6 | `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기"와 "도는 동안과 밖에서 끊길 때" |
| `verify-hung-check/intent.md` | 29-32 | 무엇 7, 8, 9 | `docs/wiki/architecture/check-commands.md`의 "언제 끊나" |
| `verify-hung-check/intent.md` | 33-42 | 왜, 재현 | `docs/wiki/lessons/verify.md`의 "겪은 일", "잰 수", "검사를 고칠 때" |
| `verify-hung-check/intent.md` | 43-45 | Node 25.8.0 | 옮기지 않음: 끝남: Node 26으로 올림(TASKS.md T-043) |
| `verify-hung-check/intent.md` | 46-46 | `prove-check`와 실행기의 같은 약점 | 옮기지 않음: 고침(`prove-check`는 `scripts/lib/verify/limited.mjs`, 실행기의 세션은 `scripts/lib/auto/claude.mjs`) |
| `verify-hung-check/intent.md` | 47-51 | 남은 한계 | `docs/wiki/architecture/check-commands.md`의 "한계"와 "언제 끊나". Stop hook의 제한은 `docs/wiki/architecture/stop-hook.md` |
| `verify-hung-check/intent.md` | 52-55 | 용어 | `docs/wiki/architecture/check-commands.md`의 "언제 끊나" |
| `verify-hung-check/intent.md` | 56-59 | 결정 | 옮기지 않음: 아래 절이나 다른 파일을 가리키는 말, "없음" |
| `verify-hung-check/intent.md` | 60-63 | 정상으로 끝난 뒤의 배경 프로세스 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나" |
| `verify-hung-check/intent.md` | 64-66 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `verify-hung-check/questions.md` | 1-6 | 배경 | `docs/wiki/architecture/check-commands.md` |
| `verify-hung-check/questions.md` | 7-9 | 질문 1, 2, 3 | `docs/wiki/decisions/verify.md`의 "명령을 돌리고 끊기", `docs/wiki/architecture/check-commands.md`의 "한계" |
| `verify-hung-check/questions.md` | 10-10 | 질문 4 red 확인 | `docs/wiki/architecture/check-commands.md`의 "시간 초과의 판정" |
| `verify-hung-check/questions.md` | 11-11 | 질문 5 Node | 옮기지 않음: 끝남: Node 26으로 올림(TASKS.md T-043) |
| `verify-hung-check/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `verify-hung-check/cross-review.md` | 19-22 | 비밀 값, 남는 자식 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나"와 "한계" |
| `verify-hung-check/cross-review.md` | 23-23 | 신호 때의 worktree | `docs/wiki/architecture/verify.md`의 "도는 동안과 밖에서 끊길 때" |
| `verify-hung-check/cross-review.md` | 24-25 | 무활동, 배경 프로세스 | `docs/wiki/architecture/check-commands.md`의 "언제 끊나"와 "어떻게 끊나" |
| `verify-hung-check/cross-review.md` | 26-26 | 서명 | `docs/wiki/architecture/verify.md`의 "같은 실패를 세고 멈추기" |
| `verify-hung-check/cross-review.md` | 27-28 | 기준 없는 약속, 안내 문서 | `docs/wiki/architecture/check-commands.md`의 "한계"(업데이트의 안내). 나머지는 옮기지 않음: 했음(`product/features/verify-hung-check/acceptance.json`, `docs/pmaster/how-it-works.md`) |
| `verify-hung-check/cross-review.md` | 29-30 | 멈춤 버그의 red, 코드 교착 | `docs/wiki/architecture/check-commands.md`의 "시간 초과의 판정" |
| `verify-hung-check/cross-review.md` | 31-33 | 나머지 건너뛰기, 더 작은 대안 | `docs/wiki/decisions/verify.md`의 "명령을 돌리고 끊기" |
| `verify-parallel/intent.md` | 1-10 | 제목, 계기, 성공 기준 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/architecture/verify.md`의 "완료 기준을 함께 돌리기" |
| `verify-parallel/intent.md` | 11-18 | 결정표 | `docs/wiki/architecture/verify.md`의 "완료 기준을 함께 돌리기", `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `verify-parallel/intent.md` | 19-25 | AI가 가정한 것 | `docs/wiki/architecture/verify.md`의 "완료 기준을 함께 돌리기" |
| `verify-parallel/intent.md` | 26-30 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `verify-parallel/intent.md` | 31-35 | 측정 | `docs/wiki/lessons/verify.md`의 "잰 수" |
| `verify-parallel/intent.md` | 36-39 | 하지 않는 것 | `docs/wiki/decisions/verify.md`의 "판정과 세기". 자율 작업의 절차는 옮기지 않음: 따로 끝남(`docs/adr/0018`) |
| `verify-parallel/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `verify-parallel/cross-review.md` | 19-21 | 예외가 나면 함께 끝냄 | `docs/wiki/architecture/verify.md`의 "완료 기준을 함께 돌리기" |
| `verify-parallel/cross-review.md` | 22-22 | 작업 줄을 지운 까닭 | 옮기지 않음: 남는 `product/features/verify-parallel/progress.md`에 있음 |
| `verify-parallel/cross-review.md` | 23-24 | `verify.alone`의 오타, `running.json` | `docs/wiki/architecture/verify.md`의 "완료 기준을 함께 돌리기"와 "도는 동안과 밖에서 끊길 때" |
| `verify-parallel/cross-review.md` | 25-26 | 상한 16 | `docs/wiki/architecture/verify.md`의 "완료 기준을 함께 돌리기" |
| `verify-temp-cleanup/intent.md` | 1-10 | 제목, 계기, 성공 기준 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/architecture/check-commands.md`의 "임시 폴더" |
| `verify-temp-cleanup/intent.md` | 11-16 | 무엇 | `docs/wiki/architecture/check-commands.md`의 "임시 폴더" |
| `verify-temp-cleanup/intent.md` | 17-21 | 왜 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/decisions/verify.md`의 "명령을 돌리고 끊기" |
| `verify-temp-cleanup/intent.md` | 22-24 | 범위 밖: prove-check, `TMPDIR`을 읽지 않는 프로그램 | `docs/wiki/architecture/check-commands.md`의 "한계" |
| `verify-temp-cleanup/intent.md` | 25-26 | 이미 쌓인 폴더, SIGKILL, 직접 돌린 테스트 | `docs/wiki/architecture/check-commands.md`의 "한계"와 "임시 폴더"(직접 돌린 테스트는 뒤에 고침). 이미 쌓인 폴더는 옮기지 않음: 그때 한 번의 일 |
| `verify-temp-cleanup/intent.md` | 27-31 | 배경 프로세스의 폴더 | `docs/wiki/architecture/check-commands.md`의 "임시 폴더" |
| `verify-temp-cleanup/intent.md` | 32-35 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `verify-temp-cleanup/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `verify-temp-cleanup/cross-review.md` | 19-22 | prove-check, Java | `docs/wiki/architecture/check-commands.md`의 "한계" |
| `verify-temp-cleanup/cross-review.md` | 23-25 | 지우지 못함, 만들지 못함, 중단 | `docs/wiki/architecture/check-commands.md`의 "임시 폴더", `docs/wiki/architecture/verify.md`의 "도는 동안과 밖에서 끊길 때" |
| `verify-temp-cleanup/cross-review.md` | 26-27 | 시험의 시간, 기록과 주석 | 옮기지 않음: 그 PR 안에서 고침(`scripts/test/verify-temp-cleanup.test.mjs`) |
| `verify-temp-cleanup/cross-review.md` | 28-29 | 실행기를 하나로 | 옮기지 않음: 하지 않음. 끊기를 함께 쓰는 `scripts/lib/verify/limited.mjs`가 뒤에 생김 |
| `task-number-twice/intent.md` | 1-12 | 제목, 계기, 성공 기준 | `docs/wiki/lessons/verify.md`의 "겪은 일", `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것" |
| `task-number-twice/intent.md` | 13-18 | 무엇: verify와 land | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것", `docs/adr/0044` |
| `task-number-twice/intent.md` | 19-20 | T-161의 새 번호 | 옮기지 않음: 했음(남는 `product/features/task-number-twice/progress.md`) |
| `task-number-twice/intent.md` | 21-25 | 왜 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것", `docs/adr/0044` |
| `task-number-twice/intent.md` | 26-29 | 범위 밖: 번호 매기기, ADR 번호 | 옮기지 않음: 하지 않기로 한 것이고 규칙이 아님. 번호가 겹쳤을 때 할 일은 `scripts/lib/verify/tasks.mjs`의 `twiceText`에 있음 |
| `task-number-twice/intent.md` | 30-31 | 검사 뒤에 끼어든 머지 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것" |
| `task-number-twice/intent.md` | 32-35 | 용어 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `task-number-twice/intent.md` | 36-45 | 결정표 | `docs/wiki/decisions/verify.md`의 "판정과 세기"(버린 방법), `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것", `docs/adr/0044` |
| `task-number-twice/intent.md` | 46-52 | 코드 블록, 들여쓴 줄, 새 `TASKS.md` | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것" |
| `task-number-twice/intent.md` | 53-56 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `task-number-twice/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것", `docs/adr/0044` |
| `task-number-twice/questions.md` | 5-8 | Q1 | `docs/adr/0044` |
| `task-number-twice/questions.md` | 9-13 | Q2 알리는 곳 | `docs/wiki/decisions/verify.md`의 "판정과 세기" |
| `task-number-twice/questions.md` | 14-17 | Q3 같은 작업이 두 줄 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것", `docs/wiki/decisions/verify.md` |
| `task-number-twice/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `task-number-twice/cross-review.md` | 21-24 | 합친 결과로 봄, 줄 수를 셈 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것", `docs/adr/0044` |
| `task-number-twice/cross-review.md` | 25-28 | 기준의 단계, 새 번호, 표 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것". 나머지는 옮기지 않음: 했음(`product/features/task-number-twice/acceptance.json`) |
| `task-number-twice/cross-review.md` | 29-29 | verify와 같은 함수 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것" |
| `task-number-twice/cross-review.md` | 30-31 | 머지 직전에 확인 | `docs/wiki/architecture/verify.md`의 "TASKS.md에서 보는 것"(한계로) |
| `stop-hook-slow-verify/intent.md` | 1-5 | 제목 | 옮기지 않음: 제목, 종류, 상태. 작업 줄은 `TASKS.md`에, 승인은 남는 `progress.md`에 있음 |
| `stop-hook-slow-verify/intent.md` | 6-12 | 무엇이 잘못됐나, 생기는 곳 | `docs/wiki/architecture/stop-hook.md`의 "흐름"과 "verify가 오래 걸리면" |
| `stop-hook-slow-verify/intent.md` | 13-18 | 고침 1 | `docs/wiki/architecture/stop-hook.md`의 "verify가 오래 걸리면" |
| `stop-hook-slow-verify/intent.md` | 19-24 | 고침 2 | `docs/wiki/architecture/stop-hook.md`의 "이미 확인한 내용은 다시 돌리지 않는다" |
| `stop-hook-slow-verify/intent.md` | 25-26 | 고침 3 | `docs/wiki/architecture/stop-hook.md`의 "verify가 오래 걸리면" |
| `stop-hook-slow-verify/intent.md` | 27-36 | 알고 받아들이는 것 | `docs/wiki/architecture/stop-hook.md`의 "알고 받아들이는 것"과 "이미 확인한 내용은 다시 돌리지 않는다"(이 기록은 멈춤에만 씀) |
| `stop-hook-slow-verify/intent.md` | 37-41 | 범위 밖: 제한 늘리기 | `docs/wiki/decisions/verify.md`의 "Stop hook" |
| `stop-hook-slow-verify/intent.md` | 42-45 | hook의 제한을 정하는 법 | `docs/wiki/architecture/stop-hook.md`의 "verify가 오래 걸리면" |
| `stop-hook-slow-verify/intent.md` | 46-48 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `stop-hook-slow-verify/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/stop-hook.md` |
| `stop-hook-slow-verify/questions.md` | 5-8 | Q1 | `docs/wiki/decisions/verify.md`의 "Stop hook" |
| `stop-hook-slow-verify/questions.md` | 9-12 | Q2 | `docs/wiki/decisions/verify.md`의 "Stop hook" |
| `stop-hook-slow-verify/questions.md` | 13-16 | Q3 | `docs/wiki/decisions/verify.md`의 "Stop hook" |
| `stop-hook-slow-verify/cross-review.md` | 1-8 | 자리 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `stop-hook-slow-verify/cross-review.md` | 9-9 | Codex 구독이 시작하지 못한 오류 | 옮기지 않음: T-111이 오류를 적고 이 파일을 커밋 4c45bbb2에서 보라고 함(`TASKS.md`) |
| `stop-hook-slow-verify/cross-review.md` | 10-21 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `stop-hook-slow-verify/cross-review.md` | 22-26 | 시작과 끝의 해시, 배경 명령, 고정 복사본, 기준, 깨진 파일 | `docs/wiki/architecture/stop-hook.md` |
| `stop-hook-slow-verify/cross-review.md` | 27-30 | 시작점, 하위 프로젝트, 기록, 무시 파일 | `docs/wiki/architecture/stop-hook.md` |
| `stop-hook-slow-verify/cross-review.md` | 31-32 | ADR을 남길지 | `docs/wiki/decisions/verify.md`의 "Stop hook"(기록 없음으로 적음) |
| `stop-hook-slow-verify/cross-review.md` | 33-38 | 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `stop-hook-slow-verify/cross-review.md` | 39-41 | 도는 verify를 기다리기, 떼어 놓기 | `docs/wiki/decisions/verify.md`의 "Stop hook", `docs/wiki/architecture/stop-hook.md`의 "이미 확인한 내용은 다시 돌리지 않는다" |
| `gitleaks-error-reason/intent.md` | 1-7 | 제목, 무엇이 잘못됐나 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `gitleaks-error-reason/intent.md` | 8-8 | 재현 | `docs/wiki/lessons/verify.md`의 "잰 수" |
| `gitleaks-error-reason/intent.md` | 9-9 | 고침 | `docs/wiki/architecture/check-commands.md`의 "다시 돌리기와 도구 문제", `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `gitleaks-error-reason/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `gitleaks-error-reason/cross-review.md` | 21-23 | 릴리즈 글에 빠진 것 | 옮기지 않음: v2.0.0의 릴리즈 글을 고친 것. 했음(`CHANGELOG.md`) |
| `gitleaks-error-reason/cross-review.md` | 24-25 | 종료 코드와 오류를 함께, 도구 오류 목록 | `docs/wiki/architecture/check-commands.md`의 "다시 돌리기와 도구 문제" |
| `gitleaks-error-reason/cross-review.md` | 26-26 | 테스트의 임시 폴더 | `docs/wiki/architecture/check-commands.md`의 "임시 폴더" |
| `gitleaks-error-reason/cross-review.md` | 27-27 | 가짜 도구가 끝까지 읽음 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `gitleaks-error-reason/cross-review.md` | 28-28 | 정확한 되돌리기의 예외 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "되돌리기"(뒤에 고침, 이미 있음) |
| `gitleaks-error-reason/cross-review.md` | 29-30 | 옛 문서, ADR 0012의 확인 | 옮기지 않음: 그 릴리즈 전에 한 일. 결정은 `docs/adr/0012`에 있음 |
| `gitleaks-error-reason/cross-review.md` | 31-31 | 단언이 출력 원문을 보임 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `gitleaks-error-reason/cross-review.md` | 32-33 | 릴리즈 글의 틀린 문장 | 옮기지 않음: 그 릴리즈 글에서 뺌(`CHANGELOG.md`) |
| `gitleaks-error-reason/cross-review.md` | 34-38 | 종류를 돌려주게 하기 | `docs/wiki/decisions/verify.md`의 "명령을 돌리고 끊기" |
| `gitleaks-error-reason/cross-review.md` | 39-39 | 약화를 그 PR에서 적기 | 옮기지 않음: 했음(`product/features/weaker-notes/acceptance.json`) |
| `long-prompt/intent.md` | 1-12 | 제목, 무엇·누구 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `long-prompt/intent.md` | 13-20 | 잘못된 것, 고침 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `long-prompt/intent.md` | 21-26 | 고르지 않은 방법 | `docs/wiki/decisions/autonomous-work.md`의 "기록 없이 AI가 정한 것" |
| `long-prompt/intent.md` | 27-31 | 근거 | `docs/wiki/architecture/autonomous-sessions.md`(10MB). 바깥 저장소의 예는 옮기지 않음: 실제 `claude`로 확인한 것이 같은 페이지에 있음 |
| `long-prompt/intent.md` | 32-36 | 범위 밖 | `docs/wiki/architecture/autonomous-sessions.md`(40만 자, 10MB). NUL 바이트는 옮기지 않음: 바꾸지 않은 것 |
| `long-prompt/intent.md` | 37-40 | 늘 표준 입력으로 | `docs/wiki/architecture/autonomous-sessions.md`, `docs/wiki/decisions/autonomous-work.md` |
| `long-prompt/intent.md` | 41-43 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
