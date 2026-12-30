# 옮긴 기록(wiki-plans-auto-judge)

원본(`product/features/`의 36개 파일, 커밋 ee95272a)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 막힘을 바로 보류하지 않던 때의 말, 바뀐 git 설정에 멈추던 것과 봉인하지 않던 것, 화면의 글에서 뽑던 테스트 이름, 보고서에 없던 CI의 실패한 테스트 이름, 최종 점검이 세지 않던 audit 실패, 명령이 같으면 두던 링크, 세션에 남아 있던 git 로그인, 하나이던 실행기 파일.
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)만 적힌 것은 이미 거기에 있어 다시 쓰지 않았다. 있던 위키 페이지가 적힌 것도 대부분 이미 거기 있었다.
- `auto-guard`에는 기획서가 없었다. 남는 `progress.md`에서 정한 것과 배운 것만 옮겼다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `auto-blocked-hold/intent.md` | 1-13 | 제목, 계기, 한 장 요약 | `docs/wiki/lessons/autonomous-work.md`의 "막혔다고 한 작업도" 줄, `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류". 기준은 `product/features/auto-blocked-hold/acceptance.json`에 남음 |
| `auto-blocked-hold/intent.md` | 14-16 | 무엇 1: 바로 보류, PR은 초안 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류" |
| `auto-blocked-hold/intent.md` | 17-17 | 무엇 2: 다시 하지 않는 표시 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류", `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)" |
| `auto-blocked-hold/intent.md` | 18-18 | 무엇 3: 보고서의 이유, 브랜치, 남은 파일 수, 보안 내용 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류". 머지된 뒤에도 가리는 것은 T-123이 더함 |
| `auto-blocked-hold/intent.md` | 19-20 | 무엇 4, 5: Stop hook이 놓아줌, 리더에게 알림 | `docs/wiki/architecture/autonomous-runner.md`의 "판정 장치 고정", `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류", `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)" |
| `auto-blocked-hold/intent.md` | 21-26 | 왜 | `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)" |
| `auto-blocked-hold/intent.md` | 27-31 | 범위 밖 | `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)"(커밋하지 않은 변경), `docs/wiki/architecture/autonomous-merge-gate.md`의 "main 읽기와 리베이스"(main을 정확한 이름으로 읽는 것은 T-037에서 함). 머지된 작업의 요약도 뒤에 가리게 됨(`docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류") |
| `auto-blocked-hold/intent.md` | 32-36 | 용어 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-blocked-hold/intent.md` | 37-50 | 결정표 | `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)", `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류" |
| `auto-blocked-hold/intent.md` | 51-61 | 마지막 답을 읽는 표 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류"의 표 |
| `auto-blocked-hold/intent.md` | 62-65 | AI가 정한 것: 고정한 이유 글, 이유 없는 막힘 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류", `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)" |
| `auto-blocked-hold/intent.md` | 66-69 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-blocked-hold/cross-review.md` | 1-18 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-blocked-hold/cross-review.md` | 19-24 | 공개 이슈로 새는 말, 표시, git 설정이 바뀐 때, 판정 규칙 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류", `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)". 지금은 바뀐 git 설정을 되돌리고 계속함(`docs/adr/0032`) |
| `auto-blocked-hold/cross-review.md` | 25-26 | 커밋하지 않은 변경, 리더에게 알림 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류" |
| `auto-blocked-hold/cross-review.md` | 27-27 | 테스트가 엉뚱한 이유로 실패하지 않는지 | `docs/wiki/lessons/autonomous-judging.md`의 "시험을 쓸 때" |
| `auto-blocked-hold/cross-review.md` | 28-29 | 연속 보류를 견주는 법, 제각각인 이유 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류", `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)" |
| `auto-blocked-hold/cross-review.md` | 30-32 | Stop hook을 나누기, 기록하는 명령 | `docs/wiki/decisions/autonomous-judging.md`의 "막힘 (2026-12-22, AI)" |
| `auto-criteria-first/intent.md` | 1-10 | 제목, 계기, 무엇·누구, 성공 기준 | `docs/wiki/lessons/autonomous-work.md`의 표, `docs/wiki/lessons/autonomous-judging.md`의 "잰 수". 기준은 `product/features/auto-criteria-first/acceptance.json`에 남음 |
| `auto-criteria-first/intent.md` | 11-14 | 먼저 하는 판정, 머지 직전 판정 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/intent.md` | 15-16 | 저장하는 때, main에 있던 항목 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/intent.md` | 17-18 | 기준이 틀렸을 때, 리더에게 주는 글 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)". 막힘을 바로 보류하지 않는다는 말은 T-047이 바꿈(`docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류") |
| `auto-criteria-first/intent.md` | 19-20 | git 설정 비교 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/intent.md` | 21-26 | 바꾼 파일 | 옮기지 않음: 그때 고친 파일의 목록임. 지금은 여러 파일로 나뉨 |
| `auto-criteria-first/intent.md` | 27-30 | 왜 | `docs/wiki/lessons/autonomous-work.md`의 "완료 기준 때문에" 줄, `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `auto-criteria-first/intent.md` | 31-36 | 범위 밖 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)", `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준". 다른 branch 설정이 바뀌면 멈추던 것은 되돌리고 계속하는 것으로 바뀜(`docs/adr/0032`) |
| `auto-criteria-first/intent.md` | 37-42 | 용어 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-first/intent.md` | 43-45 | 결정 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/intent.md` | 46-49 | AI가 정한 것: 로그의 step, 3번이면 보류 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-first/intent.md` | 50-53 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-criteria-first/questions.md` | 1-4 | 고른 답 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/questions.md` | 5-9 | 배경: 승인본을 저장하는 때 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-first/questions.md` | 10-14 | Q1 저장하는 때 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/questions.md` | 15-17 | Q2 견주지 않는 설정 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/questions.md` | 18-19 | Q3 3번이면 보류 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/cross-review.md` | 1-18 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-criteria-first/cross-review.md` | 19-24 | main 항목, 저장, 모든 글의 규칙, 깨진 JSON | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-first/cross-review.md` | 25-26 | 로그의 구분, 기준이 틀렸을 때 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-first/cross-review.md` | 27-28 | guard가 쓰는 순간 막기 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준"(T-046에서 함) |
| `auto-criteria-guard/intent.md` | 1-13 | 제목, 계기, 한 장 요약 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준". 기준은 `product/features/auto-criteria-guard/acceptance.json`에 남음 |
| `auto-criteria-guard/intent.md` | 14-16 | 무엇 1: 언제 막나 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-guard/intent.md` | 17-17 | 무엇 2: 승인본과 실행기의 판정 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/intent.md` | 18-20 | 무엇 3~5: 초안, 되돌리기, 계산할 수 없는 쓰기 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-guard/intent.md` | 21-22 | 무엇 6: 막는 글 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-guard/intent.md` | 23-27 | 왜 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/intent.md` | 28-34 | 범위 밖 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈". 재개가 기록을 다시 읽던 것은 T-053과 T-081에서 고침(`docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인") |
| `auto-criteria-guard/intent.md` | 35-38 | 용어 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-criteria-guard/intent.md` | 39-53 | 결정표 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)", `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-guard/intent.md` | 54-57 | AI가 정한 것: 작업 찾기, 모듈 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/intent.md` | 58-61 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-criteria-guard/questions.md` | 1-6 | 배경, 승인본의 정의 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-guard/questions.md` | 7-12 | Q1 되돌리는 쓰기 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/questions.md` | 13-17 | Q2 기준 브랜치가 없을 때 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/questions.md` | 18-23 | Q3 main에 있던 항목 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-guard/questions.md` | 24-29 | Q4 어느 세션 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/questions.md` | 30-34 | Q5 계산할 수 없는 도구 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/questions.md` | 35-37 | Q6 막는 글 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `auto-criteria-guard/questions-2.md` | 1-4 | 앞 결정 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/questions-2.md` | 5-10 | Q7 실행기와 맞추는 법 | `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/questions-2.md` | 11-15 | Q8 저장된 승인본을 믿나 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)". 재개 때 견주는 것은 `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `auto-criteria-guard/cross-review.md` | 1-18 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-criteria-guard/cross-review.md` | 19-23 | 새 파일, 틀린 안내, 쓰려는 파일만, 경고 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-criteria-guard/cross-review.md` | 24-28 | 검토자 세션, 함수 하나, 저장된 승인본 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준", `docs/wiki/decisions/autonomous-judging.md`의 "완료 기준 (AI)" |
| `auto-env-tests/questions.md` | 1-7 | 배경: 세션에서만 테스트 10개가 실패 | `docs/wiki/lessons/autonomous-work.md`의 "자율 작업 안에서만" 줄 |
| `auto-env-tests/questions.md` | 8-12 | Q1 어디서 고칠까 | `docs/wiki/decisions/autonomous-judging.md`의 "그 밖" |
| `auto-env-tests/questions.md` | 13-16 | Q2 지우는 범위 | `docs/wiki/decisions/autonomous-judging.md`의 "그 밖" |
| `auto-env-tests/questions.md` | 17-20 | Q3 재현 기준 | `docs/wiki/lessons/autonomous-judging.md`의 "시험을 쓸 때", `docs/wiki/lessons/autonomous-judging.md`의 "잰 수" |
| `auto-merged-early/intent.md` | 1-5 | 제목, 상태 | 옮기지 않음: `product/features/auto-merged-early/progress.md`에 남음 |
| `auto-merged-early/intent.md` | 6-13 | 무엇이 잘못됐나 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일" |
| `auto-merged-early/intent.md` | 14-16 | 고침 1: 알아채기 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)" |
| `auto-merged-early/intent.md` | 17-18 | 고침 2: 남은 수정은 새 PR로 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)", `docs/wiki/decisions/autonomous-judging.md`의 "사람이 먼저 머지한 PR (2026-12-28, AI)". 같은 변경인 커밋을 찾는 것은 뒤에 더함 |
| `auto-merged-early/intent.md` | 19-20 | 고침 3, 4: 남은 것이 없을 때, main이 아닌 곳 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)", `docs/wiki/decisions/autonomous-judging.md`의 "사람이 먼저 머지한 PR (2026-12-28, AI)", `docs/wiki/policy/autonomous-merge.md` |
| `auto-merged-early/intent.md` | 21-22 | 고침 5, 6: 보고서, 완료 기준 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)" |
| `auto-merged-early/intent.md` | 23-23 | 고침 7: 재개 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `auto-merged-early/intent.md` | 24-26 | 고침 8, 9: 최종 점검, 적는 곳 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)", `docs/wiki/policy/autonomous-merge.md` |
| `auto-merged-early/intent.md` | 27-32 | 알고 받아들이는 것 | `docs/wiki/policy/autonomous-merge.md`, `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)" |
| `auto-merged-early/intent.md` | 33-37 | 범위 밖 | `docs/wiki/decisions/autonomous-judging.md`의 "사람이 먼저 머지한 PR (2026-12-28, AI)", `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)"(머지하지 않고 닫은 PR) |
| `auto-merged-early/intent.md` | 38-43 | 용어, 결정 | 옮기지 않음: "없음"과 진행 기록을 가리키는 말뿐임. 결정은 `docs/wiki/decisions/autonomous-judging.md`의 "사람이 먼저 머지한 PR (2026-12-28, AI)" |
| `auto-merged-early/intent.md` | 44-47 | AI가 정한 것: 새 브랜치 이름 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)", `docs/wiki/decisions/autonomous-judging.md`의 "사람이 먼저 머지한 PR (2026-12-28, AI)" |
| `auto-merged-early/intent.md` | 48-50 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-merged-early/cross-review.md` | 1-19 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-merged-early/cross-review.md` | 20-27 | 묻는 자리, 조상이 아닌 커밋, 보류와 최종 점검, 재개, 실행기 자신의 머지 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)", `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `auto-merged-early/cross-review.md` | 28-33 | 둘째 PR, 머지 방법, 다른 브랜치, 끝난 검사, 로그, 누가 머지했는지 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)" |
| `auto-merged-early/cross-review.md` | 34-37 | 보안 내용, 정책, 기대는 작업 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "막힘과 보류", `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)", `docs/wiki/policy/autonomous-merge.md` |
| `auto-merged-early/cross-review.md` | 38-45 | PR을 초안으로 열기 | `docs/wiki/decisions/autonomous-judging.md`의 "사람이 먼저 머지한 PR (2026-12-28, AI)" |
| `auto-merged-early/cross-review.md` | 46-60 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-merged-early/cross-review.md` | 61-63 | 고쳐진 지적 | 옮기지 않음: 고친 것의 확인일 뿐임. `product/features/auto-merged-early/progress.md`에 남음 |
| `auto-merged-early/cross-review.md` | 64-66 | 남긴 것 셋: 보고서의 말, 늦은 답, fast-forward | `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈". fast-forward로 올린 커밋 여럿은 실행기 자신의 커밋에서 읽게 되어 지금은 빠지지 않음(`docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)") |
| `final-check-red-tests/intent.md` | 1-12 | 제목, 한 장 요약 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/decisions/autonomous-judging.md`의 "그 밖". 기준은 `product/features/final-check-red-tests/acceptance.json`에 남음 |
| `final-check-red-tests/intent.md` | 13-24 | 무엇이 잘못됐나 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일" |
| `final-check-red-tests/intent.md` | 25-28 | 고침 | `docs/wiki/decisions/autonomous-judging.md`의 "그 밖", `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나", `docs/wiki/policy/autonomous-merge.md` |
| `final-check-red-tests/intent.md` | 29-31 | 커밋 순서 | 옮기지 않음: 그 작업의 순서일 뿐임 |
| `final-check-red-tests/intent.md` | 32-37 | 범위 밖 | `docs/wiki/decisions/autonomous-judging.md`의 "그 밖". 맡기는 말은 `docs/wiki/architecture/autonomous-start.md` |
| `final-check-red-tests/intent.md` | 38-49 | 결정, AI가 정한 것 | `docs/wiki/decisions/autonomous-judging.md`의 "그 밖" |
| `final-check-red-tests/intent.md` | 50-52 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `final-check-red-tests/cross-review.md` | 1-13 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `final-check-red-tests/cross-review.md` | 14-31 | Codex의 의견 | 옮기지 않음: 아래 결정표가 받은 것과 받지 않은 것을 모두 적음 |
| `final-check-red-tests/cross-review.md` | 32-36 | 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `final-check-red-tests/cross-review.md` | 37-46 | 결정표: 테스트의 범위와 예문 | `docs/wiki/decisions/autonomous-judging.md`의 "그 밖". 새 파일을 위험한지 적게 하는 테스트는 `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나". 나머지는 그 테스트의 글을 다듬은 것임 |
| `final-check-red-tests/cross-review.md` | 47-55 | 파일군을 분류하기 | `docs/wiki/decisions/autonomous-judging.md`의 "그 밖" |
| `final-check-red-tests/cross-review.md` | 56-58 | 둘째 검토자의 답 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `final-check-resumed/intent.md` | 1-12 | 제목, 한 장 요약 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)". 기준은 `product/features/final-check-resumed/acceptance.json`에 남음 |
| `final-check-resumed/intent.md` | 13-20 | 결정표 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `final-check-resumed/intent.md` | 21-25 | 의견과 기획 리뷰 | 옮기지 않음: `product/features/final-check-resumed/progress.md`에 남음 |
| `final-check-resumed/intent.md` | 26-29 | 무엇이 잘못됐나 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일" |
| `final-check-resumed/intent.md` | 30-32 | 고침 1: 이어받기 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `final-check-resumed/intent.md` | 33-34 | 고침 2, 3: 묻고 세기, 공개될 글 | `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)" |
| `final-check-resumed/intent.md` | 35-37 | 고침 4, 5: 하지 못한 점검, 로그 | `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `final-check-resumed/intent.md` | 38-43 | 정해 두는 것 | `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)" |
| `final-check-resumed/intent.md` | 44-50 | 범위 밖 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)" |
| `final-check-resumed/intent.md` | 51-54 | 용어 | 옮기지 않음: "없음"이라는 말뿐임 |
| `final-check-resumed/intent.md` | 55-58 | 결정 기록을 새로 쓰지 않음 | `docs/adr/0020`의 규칙을 그대로 씀 |
| `final-check-resumed/intent.md` | 59-63 | AI가 정한 것 | 이어받았다는 말을 따로 붙이지 않는 것은 `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)"(이번 점검의 지적으로 셈), 도는 중이던 실행은 `docs/wiki/lessons/autonomous-judging.md`의 "이 코드를 고칠 때" |
| `final-check-resumed/intent.md` | 64-66 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `final-check-resumed/questions.md` | 1-8 | 배경, 있던 규칙 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/adr/0020` |
| `final-check-resumed/questions.md` | 9-12 | Q1 어디까지 이어 쓰나 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `final-check-resumed/questions.md` | 13-16 | Q2 어느 점검이 묻나 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `final-check-resumed/questions.md` | 17-21 | Q3 끝난 첫 점검 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `final-check-resumed/questions.md` | 22-25 | Q4 글이 나가는 곳 | `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)", `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `final-check-resumed/questions.md` | 26-29 | Q5 점검을 하지 못했을 때 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)" |
| `final-check-resumed/questions-review.md` | 1-8 | 폴더를 만들지 못한 점검 | `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `final-check-resumed/cross-review.md` | 1-20 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `final-check-resumed/cross-review.md` | 21-25 | 제목, 둘째 점검, 세는 법 | `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)" |
| `final-check-resumed/cross-review.md` | 26-27 | 테스트 나누기, 기준의 단계 | 옮기지 않음: 기준은 `product/features/final-check-resumed/acceptance.json`에 남음 |
| `final-check-resumed/cross-review.md` | 28-30 | 로그, 버려지던 지적 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/wiki/architecture/autonomous-review.md`의 "최종 점검이 이어받은 지적 (T-120)" |
| `fix-without-ci/intent.md` | 1-8 | 제목, 한 장 요약 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)". 기준은 `product/features/fix-without-ci/acceptance.json`에 남음 |
| `fix-without-ci/intent.md` | 9-17 | 결정표 | `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `fix-without-ci/intent.md` | 18-20 | 절 안내 | 옮기지 않음: "없음"이라는 말뿐임 |
| `fix-without-ci/intent.md` | 21-27 | 무엇 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". 고정 검사를 돌린 변경은 `docs/adr/0033` |
| `fix-without-ci/intent.md` | 28-30 | 왜 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/lessons/autonomous-judging.md`의 "잰 수" |
| `fix-without-ci/intent.md` | 31-33 | 이미 승인된 기준과의 관계 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". 고친 글은 `product/features/auto-fast/acceptance.json` |
| `fix-without-ci/intent.md` | 34-37 | 범위 밖 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". 앞 커밋의 CI를 멈추는 것은 T-230에서 따로 다룸 |
| `fix-without-ci/intent.md` | 38-46 | 용어, 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `fix-without-ci/intent.md` | 47-51 | AI가 정한 것: 늦은 실패, 새 기준, 함께 도는 CI | `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)". 함께 돌아도 비용이 없다는 것은 옮기지 않음: 그때의 저장소에만 맞는 까닭임 |
| `fix-without-ci/intent.md` | 52-53 | AI가 정한 것: 짧은 제한, 설정 없음 | `docs/wiki/lessons/autonomous-judging.md`의 "시험을 쓸 때", `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)" |
| `fix-without-ci/intent.md` | 54-57 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `fix-without-ci/cross-review.md` | 1-13 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `fix-without-ci/cross-review.md` | 14-31 | Codex의 의견 | 옮기지 않음: 아래 결정표가 받은 것과 받지 않은 것을 모두 적음 |
| `fix-without-ci/cross-review.md` | 32-35 | 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `fix-without-ci/cross-review.md` | 36-41 | 결정표: 알려진 실패, 모두 답한 뒤, 3번, 기준의 글 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)" |
| `fix-without-ci/cross-review.md` | 42-46 | 결정표: 반박, 도는 실행의 로그, 끝나지 않음, 멈춘 테스트, 새 기준 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/lessons/autonomous-judging.md`의 "시험을 쓸 때", `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)". 도는 실행의 로그는 뒤에 다른 길로 받게 됨(T-232) |
| `fix-without-ci/cross-review.md` | 47-55 | 앞 커밋의 CI가 나중에 실패 | `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)" |
| `fix-without-ci/cross-review.md` | 56-67 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `fix-without-ci/cross-review.md` | 68-78 | Codex의 의견 | 옮기지 않음: 아래 결정표가 받은 것과 받지 않은 것을 모두 적음 |
| `fix-without-ci/cross-review.md` | 79-82 | 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `fix-without-ci/cross-review.md` | 83-88 | CI 실패와 지적을 따로 세기, 테스트, 끝난 결과 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)" |
| `fix-without-ci/cross-review.md` | 89-92 | 적용 범위, 로그가 없는 까닭, 늦게 뜬 실패, 다른 관문 이유 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `fix-without-ci/cross-review.md` | 93-101 | 따로 세는 구조 | `docs/wiki/decisions/autonomous-judging.md`의 "CI를 기다리지 않고 고치기 (hyeonjun이 기획을 승인, 2026-12-28)" |
| `frozen-check-logs/intent.md` | 1-10 | 제목, 계기, 성공 기준 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)". 기준은 `product/features/frozen-check-logs/acceptance.json`에 남음 |
| `frozen-check-logs/intent.md` | 11-20 | 결정표 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)", `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)". CI에서 실패한 이름은 T-080부터 보고서에 나옴 |
| `frozen-check-logs/intent.md` | 21-23 | 절 안내 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-check-logs/intent.md` | 24-27 | 무엇 1, 2: 이름 뽑기와 적기 | `docs/wiki/architecture/test-reports.md`, `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)". 지금은 화면의 글보다 테스트 도구의 보고서를 먼저 읽음(`docs/adr/0064`) |
| `frozen-check-logs/intent.md` | 28-30 | 무엇 3~5: 남기기, 리더, 보고서 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)" |
| `frozen-check-logs/intent.md` | 31-32 | 고칠 문서 | 옮기지 않음: 그때 고친 문서의 목록임 |
| `frozen-check-logs/intent.md` | 33-36 | 왜 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)" |
| `frozen-check-logs/intent.md` | 37-44 | 범위 밖 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)", `docs/wiki/architecture/test-reports.md`. T-044, T-079, T-080은 모두 끝남 |
| `frozen-check-logs/intent.md` | 45-49 | 용어 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)", `docs/wiki/architecture/verify.md` |
| `frozen-check-logs/intent.md` | 50-53 | 결정 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-check-logs/intent.md` | 54-59 | AI가 정한 것: 보관과 크기 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-check-logs/intent.md` | 60-62 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-check-logs/questions.md` | 1-6 | 배경 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)" |
| `frozen-check-logs/questions.md` | 7-7 | 1 이름을 뽑는 곳 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-check-logs/questions.md` | 8-9 | 2 남기는 것 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-check-logs/questions.md` | 10-11 | 3, 4 보고서와 머지된 작업 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-check-logs/questions.md` | 12-17 | 두 번째 질문의 배경 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `frozen-check-logs/questions.md` | 18-23 | CI에서 실패한 이름, 정정 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차"(T-080에서 함) |
| `frozen-check-logs/cross-review.md` | 1-18 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `frozen-check-logs/cross-review.md` | 19-23 | 이름 뽑기, 합집합, 결과 파일이 없을 때, 기록을 덮어씀 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)", `docs/wiki/architecture/test-reports.md` |
| `frozen-check-logs/cross-review.md` | 24-27 | 공개되는 글, 브랜치가 정하는 이름, 용량 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그 (T-054, scripts/lib/auto/check-logs.mjs)", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-check-logs/cross-review.md` | 28-28 | import 오류로 실패하는 테스트 | `docs/wiki/lessons/autonomous-judging.md`의 "시험을 쓸 때" |
| `frozen-check-logs/cross-review.md` | 29-33 | CI의 이름, 근거, 로그만 남기기, audit 실패 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)", `docs/wiki/architecture/autonomous-review.md`의 "최종 점검의 audit (T-080)" |
| `frozen-package-json/intent.md` | 1-12 | 제목, 한 장 요약 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소". 기준은 `product/features/frozen-package-json/acceptance.json`에 남음 |
| `frozen-package-json/intent.md` | 13-20 | 결정표 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-package-json/intent.md` | 21-23 | 절 안내 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-package-json/intent.md` | 24-30 | 무엇이 잘못됐나 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `frozen-package-json/intent.md` | 31-36 | 고침 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `frozen-package-json/intent.md` | 37-44 | 범위 밖 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소"(npm을 걷어내는 작업), `docs/wiki/lessons/autonomous-judging.md`의 "이 코드를 고칠 때"(이미 시작한 실행), `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차"(CI만으로 판정) |
| `frozen-package-json/intent.md` | 45-48 | 용어 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-package-json/intent.md` | 49-52 | 의견이 갈린 것 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-package-json/intent.md` | 53-57 | AI가 정한 것: WEAKER와 결정 기록 | 옮기지 않음: 그 변경의 기록을 어디에 둘지일 뿐임 |
| `frozen-package-json/intent.md` | 58-60 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-package-json/questions.md` | 1-13 | 배경, 그때의 동작 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `frozen-package-json/questions.md` | 14-18 | 1 읽을 수 있는 링크 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-package-json/questions.md` | 19-24 | 2 읽을 수 없는 파일 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-package-json/questions.md` | 25-27 | 3 JSON이 아닌 글 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `frozen-package-json/cross-review.md` | 1-13 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `frozen-package-json/cross-review.md` | 14-33 | Codex의 의견 | 옮기지 않음: 아래 결정표가 받은 것과 받지 않은 것을 모두 적음 |
| `frozen-package-json/cross-review.md` | 34-38 | 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `frozen-package-json/cross-review.md` | 39-44 | 결정표: 같은 명령의 링크, 읽기 실패, 폴더 밖 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)". 명령이 같으면 링크를 두던 것은 뒤에 바뀜 |
| `frozen-package-json/cross-review.md` | 45-49 | 결정표: 지운 파일, 로그, 폴더 안의 기준, 배열과 null | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-package-json/cross-review.md` | 50-57 | 다른 임시 폴더에서 돌리기 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-settings-writable/intent.md` | 1-12 | 제목, 한 장 요약 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일". 기준은 `product/features/frozen-settings-writable/acceptance.json`에 남음 |
| `frozen-settings-writable/intent.md` | 13-18 | 결정표 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-settings-writable/intent.md` | 19-21 | 절 안내 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-settings-writable/intent.md` | 22-25 | 무엇이 잘못됐나 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `frozen-settings-writable/intent.md` | 26-31 | 고침 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `frozen-settings-writable/intent.md` | 32-33 | 읽기 전용은 경계가 아님 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-settings-writable/intent.md` | 34-42 | 범위 밖 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/lessons/autonomous-judging.md`의 "이 코드를 고칠 때"(이미 시작한 실행). 설정이 없던 커밋에 고정 설정이 들지 않는 것은 옮기지 않음: 검사가 커밋이 아니라 폴더의 파일을 읽어 판정이 같음 |
| `frozen-settings-writable/intent.md` | 43-46 | 용어 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-settings-writable/intent.md` | 47-50 | 결정 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-settings-writable/intent.md` | 51-55 | AI가 정한 것: WEAKER와 결정 기록 | 옮기지 않음: 그 변경의 기록을 어디에 둘지일 뿐임 |
| `frozen-settings-writable/intent.md` | 56-58 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `frozen-settings-writable/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소" |
| `frozen-settings-writable/questions.md` | 5-10 | 1 쓸 수 있게 하는 법 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-settings-writable/questions.md` | 11-13 | 2 잃는 것 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-settings-writable/cross-review.md` | 1-20 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `frozen-settings-writable/cross-review.md` | 21-26 | 폴더였던 설정, 링크 시험, package.json, 바뀐 설정을 읽는 범위 | `docs/wiki/architecture/autonomous-judging.md`의 "따로 만든 저장소", `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `frozen-settings-writable/cross-review.md` | 27-28 | 권한만 바꾸기 | `docs/wiki/decisions/autonomous-judging.md`의 "고정 검사 (AI)" |
| `resume-criteria/intent.md` | 1-14 | 제목, 한 장 요약 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인". 기준은 `product/features/resume-criteria/acceptance.json`에 남음 |
| `resume-criteria/intent.md` | 15-17 | 무엇 1: 견줄 작업 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `resume-criteria/intent.md` | 18-20 | 무엇 2: 견주는 쪽 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/intent.md` | 21-23 | 무엇 3: 다르면 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/intent.md` | 24-24 | 무엇 4: 없거나 지워진 것 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/intent.md` | 25-25 | 무엇 5: origin에 묻기 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `resume-criteria/intent.md` | 26-27 | 바꾼 파일 | 옮기지 않음: 그때 고친 파일의 목록임 |
| `resume-criteria/intent.md` | 28-31 | 왜 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/intent.md` | 32-38 | 범위 밖 | `docs/adr/0020`(나머지 값과 고정 복사본, T-081), `docs/wiki/architecture/autonomous-resume.md`의 "한계", `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈" |
| `resume-criteria/intent.md` | 39-43 | 용어 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인", `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준" |
| `resume-criteria/intent.md` | 44-53 | 결정표 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)"(origin을 읽지 못할 때) |
| `resume-criteria/intent.md` | 54-57 | AI가 정한 것: 항목의 순서 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `resume-criteria/intent.md` | 58-60 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `resume-criteria/questions.md` | 1-6 | 배경 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/adr/0020` |
| `resume-criteria/questions.md` | 7-9 | 1 무엇과 견줄까 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/questions.md` | 10-13 | 2 다르면 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/questions.md` | 14-16 | 3 저장본이 없으면 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/questions.md` | 17-17 | 4 다른 값 | `docs/adr/0020` |
| `resume-criteria/questions-2.md` | 1-6 | 앞 결정과 지적 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/questions-2.md` | 7-9 | 1 한 건이 다를 때 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/questions-2.md` | 10-12 | 2 다음 작업의 방향 | `docs/adr/0020` |
| `resume-criteria/cross-review.md` | 1-18 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `resume-criteria/cross-review.md` | 19-22 | 로컬 ref, 커밋 이름으로 받기, 지워진 브랜치 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-criteria/cross-review.md` | 23-24 | 판정한 커밋만 올리기, 뒤에 더한 기준, 브랜치가 없음 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `resume-criteria/cross-review.md` | 25-26 | 되돌린 정상 작업, 바뀐 git 설정 | `docs/wiki/architecture/autonomous-resume.md`의 "한계". 바뀐 주소와 설정은 뒤에 견주게 됨(`docs/adr/0063`) |
| `resume-criteria/cross-review.md` | 27-28 | 제한 시간, 로그, 다음 작업 | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인" |
| `resume-criteria/cross-review.md` | 29-31 | 한 건이면 멈출까, 고정 복사본 | `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/adr/0020` |
| `resume-record/intent.md` | 1-14 | 제목, 한 장 요약 | `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)". 기준은 `product/features/resume-record/acceptance.json`에 남음 |
| `resume-record/intent.md` | 15-20 | 무엇 1: 봉인 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/adr/0020` |
| `resume-record/intent.md` | 21-22 | 무엇 2: 재개 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `resume-record/intent.md` | 23-24 | 완료 기준의 예외, 머지하다 멈춘 PR | `docs/wiki/architecture/autonomous-resume.md`의 "완료 기준 확인", `docs/wiki/architecture/autonomous-merge-gate.md`의 "사람이 먼저 머지한 PR (T-216)" |
| `resume-record/intent.md` | 25-25 | 보류는 지킴 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/adr/0020`. 리더가 git 설정을 바꾸면 봉인하지 않던 것은 바뀜: 지금은 계속함 |
| `resume-record/intent.md` | 26-27 | 무엇 3, 4: 고정 복사본, 재개하지 않는 때 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `resume-record/intent.md` | 28-30 | 무엇 5~7: origin을 읽지 못함, 알림, 치우기 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `resume-record/intent.md` | 31-31 | 고치는 곳 | 옮기지 않음: 그때 고친 파일의 목록임 |
| `resume-record/intent.md` | 32-43 | 왜 | `docs/adr/0020`의 맥락, `docs/wiki/lessons/autonomous-judging.md`의 "겪은 일". 값마다 무엇이 일어났는지는 옮기지 않음: 봉인한 뒤로 그 값을 쓰지 않음 |
| `resume-record/intent.md` | 44-49 | 범위 밖 | `docs/wiki/architecture/autonomous-resume.md`의 "한계", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)"(T-094). 로그인은 T-093(`docs/adr/0041`), origin의 주소는 `docs/adr/0063`이 다룸 |
| `resume-record/intent.md` | 50-55 | 용어 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/wiki/architecture/autonomous-runner.md`의 "판정 장치 고정" |
| `resume-record/intent.md` | 56-65 | 결정표 | `docs/adr/0020`, `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-record/intent.md` | 66-71 | AI가 정한 것: ref 이름, 리더 앞의 봉인, 덮어쓰기 | `docs/adr/0020`, `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/wiki/architecture/autonomous-resume.md`의 "확인하지 않은 것" |
| `resume-record/intent.md` | 72-75 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `resume-record/questions.md` | 1-4 | 배경 | `docs/adr/0020` |
| `resume-record/questions.md` | 5-9 | 1 origin에 남길 것 | `docs/adr/0020` |
| `resume-record/questions.md` | 10-12 | 2 남기지 못하거나 없을 때 | `docs/adr/0020` |
| `resume-record/questions.md` | 13-15 | 3 고정 복사본을 확인하는 쪽 | `docs/adr/0020` |
| `resume-record/questions.md` | 16-18 | 4 바뀐 것을 알리는 법 | `docs/adr/0020`, `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `resume-record/questions.md` | 19-21 | 5 승인된 기준과 부딪히는 곳 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)" |
| `resume-record/questions.md` | 22-22 | 6 리더의 git 로그인 | `docs/adr/0041` |
| `resume-record/cross-review.md` | 1-20 | 검토의 자리와 안내 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `resume-record/cross-review.md` | 21-25 | 빠진 값, 봉인에 없는 검토 파일 | `docs/wiki/lessons/autonomous-judging.md`의 "이 코드를 고칠 때", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)", `docs/adr/0020` |
| `resume-record/cross-review.md` | 26-27 | 다시 고정하지 않기, 첫 봉인의 실패와 제한 시간 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `resume-record/cross-review.md` | 28-28 | 형식 번호 | `docs/adr/0020`. 형식이 달라지면 재개하지 않는다는 말은 틀렸음 |
| `resume-record/cross-review.md` | 29-33 | 치우는 범위, node_modules, 실행 번호, 공개 저장소, 알림 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `resume-record/cross-review.md` | 34-36 | git 로그인, 승인된 기준, approval.json | `docs/adr/0041`, `docs/wiki/decisions/autonomous-judging.md`의 "재개와 최종 점검 (AI)", `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다 (T-081, scripts/lib/auto/record.mjs, docs/adr/0020)" |
| `resume-record/cross-review.md` | 37-38 | 이름에 맞는 테스트, 결정표 | `docs/wiki/lessons/autonomous-judging.md`의 "시험을 쓸 때" |
| `resume-record/cross-review.md` | 39-48 | 해시만 올리기, 재개를 없애기 | `docs/adr/0020` |
