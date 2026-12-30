# 옮긴 기록(wiki-plans-auto-start)

원본(`product/features/`의 35개 파일, 커밋 75fe38f0)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 이어받을 때만 필요하던 `gitleaks`(지금은 늘 필요), 보지 않던 `add-task`(지금은 같은 판단을 받음), 리더 세션에 남아 있던 git 로그인(지금은 없음), 보고서의 차례와 맨 위의 "하실 일"(T-254), 실패한 검사가 없으면 빠지던 멈춘 작업(T-080), 언어와 상관없이 한국어이던 기록 표시.
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)이 적힌 것은 원문이 거기에 있다. 원본이 말하는 `docs/topics/autonomous-work.md`는 지금 위키의 자율 작업 페이지들이다.
- 알림과 보고서의 글은 시작 페이지와 세션 페이지에 있던 것을 새 페이지 하나로 모았다.
- `next-start-same-moment`에는 기획서가 없었다. 남는 `progress.md`에서 정한 것과 배운 것만 옮겼다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `auto-handover/intent.md` | 1-5 | 제목, 상태, 작업 번호 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기". 기준은 `product/features/auto-handover/acceptance.json`에 남음 |
| `auto-handover/intent.md` | 6-6 | 무엇·누구: 말 한마디로 맡기고 시작됐는지 확인해 알림 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/features/autonomous-work.md`의 "지금 동작" |
| `auto-handover/intent.md` | 7-12 | 성공 기준 다섯 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기", "도는 실행 뒤에 줄 서기". 기준은 `product/features/auto-handover/acceptance.json`에 남음 |
| `auto-handover/intent.md` | 13-20 | 결정표: 승인으로 보는 것, "나머지"의 범위, 누가 하나, 나누기 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기", `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때". 원문은 `docs/adr/0050` |
| `auto-handover/intent.md` | 21-25 | 아래 절을 가리키는 두 줄, 인터뷰 생략 | 옮기지 않음: 가리키기만 하는 줄이고, 인터뷰를 생략한 까닭은 그 기획의 절차 기록임 |
| `auto-handover/intent.md` | 26-31 | 무엇: 말의 뜻은 AI가 읽음, `handover` 명령, `prepare`와 같은 규칙 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 32-39 | hook이 확인하는 조건, 읽은 목록을 승인에 적기 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 40-41 | 실행기가 맡은 것을 확인(최대 2분)하고 알리기, 이미 돌 때 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/architecture/autonomous-handover.md`의 "도는 실행 뒤에 줄 서기" |
| `auto-handover/intent.md` | 42-43 | 대화 기록을 읽지 못할 때 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", "한계" |
| `auto-handover/intent.md` | 44-45 | 백그라운드 창의 `/pmx-auto <범위>` | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `auto-handover/intent.md` | 46-47 | 맡긴 문장은 비공개로 확인된 저장소의 보고서에만 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 48-50 | `from: <브랜치>`에서 시작하고 main과 합치기 | `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기", `docs/wiki/decisions/autonomous-start.md`의 "이어받기와 줄 서기". 지금은 합치지 않고 리베이스함 |
| `auto-handover/intent.md` | 51-51 | 자기가 바꾼 것만 커밋, 섞인 파일, `git.autoCommit`이 꺼졌을 때 | `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기" |
| `auto-handover/intent.md` | 52-52 | 지저분한 폴더에서도 시작, 검사 도구는 origin/main에서 | `docs/wiki/architecture/autonomous-handover.md`의 "main의 도구로 시작하기", `docs/wiki/decisions/autonomous-start.md`의 "이어받기와 줄 서기" |
| `auto-handover/intent.md` | 53-53 | 줄 서기: 차례에 다시 보는 것, 줄이 멈추는 때, status와 stop | `docs/wiki/architecture/autonomous-handover.md`의 "도는 실행 뒤에 줄 서기", `docs/wiki/decisions/autonomous-start.md`의 "이어받기와 줄 서기" |
| `auto-handover/intent.md` | 54-55 | 사람만 할 수 있는 일이 필요한 작업은 빼고 알림 | `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기", `docs/wiki/decisions/autonomous-start.md`의 "이어받기와 줄 서기" |
| `auto-handover/intent.md` | 56-62 | 그대로 두는 것: `git.autoMerge`, 머지 조건, 창 조종 막기, 동시에 2개 | `docs/wiki/features/autonomous-work.md`의 "지금 동작", `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", "한계". 정책은 `docs/adr/0050` |
| `auto-handover/intent.md` | 63-65 | 왜: 다섯 번 손을 댐, 백그라운드 창에서 시작되지 않음 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일", `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 66-67 | 버튼이 있던 까닭과 대신하는 것 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기". 원문은 `docs/adr/0050` |
| `auto-handover/intent.md` | 68-73 | 범위 밖 넷 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 74-78 | 용어: 맡기기(`handover`) | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 79-87 | 작업 둘로 나누기, 기준을 다른 폴더에 두는 까닭 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때" |
| `auto-handover/intent.md` | 88-92 | 결정 셋 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 93-98 | AI가 정한 것: 뜻과 출처, 12시간, 한 번만, 대화에 나온 작업만 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기", `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 99-99 | 휴대폰이나 웹에서 보낸 말 | `docs/wiki/architecture/autonomous-start.md`의 "확인하지 않은 것" |
| `auto-handover/intent.md` | 100-100 | 확인하는 자리는 이미 있는 hook | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/intent.md` | 101-103 | 겹치는 `from`, 충돌은 리더가 풂, 여러 개의 줄 | `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기", "도는 실행 뒤에 줄 서기" |
| `auto-handover/intent.md` | 104-108 | 되돌리기 어려운 결정 둘 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기", `docs/wiki/architecture/autonomous-start.md`의 "한계". 원문은 `docs/adr/0050` |
| `auto-handover/cross-review.md` | 1-11 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-handover/cross-review.md` | 12-35 | 기획 검토의 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 40-57줄의 표에 있고 그 표를 옮겼음 |
| `auto-handover/cross-review.md` | 36-41 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `auto-handover/cross-review.md` | 42-44 | 기준을 두 폴더로, 멈춘 뒤 다시 시작, 절차의 자리 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때", `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/cross-review.md` | 45-48 | 이미 도는 때, 출처의 허용 목록, 대화 기록 위조, 목록 바꿔치기 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", "한계", `docs/wiki/architecture/autonomous-handover.md`의 "도는 실행 뒤에 줄 서기" |
| `auto-handover/cross-review.md` | 49-50 | 맡긴 문장의 공개, `autoCommit` | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기" |
| `auto-handover/cross-review.md` | 51-54 | 줄의 재확인, hook도 뜻을 볼까, 범위를 hook이 봄, 실패 뒤의 줄 | `docs/wiki/architecture/autonomous-handover.md`의 "도는 실행 뒤에 줄 서기", `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기", "이어받기와 줄 서기", `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/cross-review.md` | 55-58 | 기록을 못 읽을 때, 섞인 변경, 비공식 기록에 기댐 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", "한계", `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기". 기록에 기대는 까닭은 `docs/adr/0050` |
| `auto-handover/cross-review.md` | 59-66 | 처음부터 다시 본 제안: `/pmx-auto`만 넓히기 | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기". 원문은 `docs/adr/0050` |
| `auto-handover/cross-review.md` | 67-78 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-handover/cross-review.md` | 79-94 | 코드 검토의 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 99-122줄의 표에 있고 그 표를 옮겼음 |
| `auto-handover/cross-review.md` | 95-100 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `auto-handover/cross-review.md` | 101-104 | 두 창의 목록, "전부"의 뜻, 하지 말라는 말, 그 테스트 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기", `docs/wiki/lessons/autonomous-start.md`의 "고칠 때 지킬 것" |
| `auto-handover/cross-review.md` | 105-105 | 보안 지적 5건 | 옮기지 않음: 이미 고침. 확인은 `scripts/test/auto-handover-words.test.mjs`에 있음 |
| `auto-handover/cross-review.md` | 106-109 | 질문의 안내, 자연스러운 말, 다른 폴더, 맡자마자 끝난 실행기 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", "말로 맡기기", `docs/wiki/lessons/autonomous-start.md`의 "고칠 때 지킬 것" |
| `auto-handover/cross-review.md` | 110-115 | 2회차: 부정하는 말, "취소 버튼", "위 작업 전부", 두 창, 안내, 보안 1건 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기", `docs/wiki/lessons/autonomous-start.md`의 "고칠 때 지킬 것". 보안 지적은 이미 고침(`scripts/test/auto-handover-words.test.mjs`) |
| `auto-handover/cross-review.md` | 116-119 | 3회차: 덮어써진 보고서 글, 미루는 말, 막힌 평범한 말, "로그인 작업 전부" | `docs/wiki/lessons/autonomous-start.md`의 "고칠 때 지킬 것", `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/cross-review.md` | 120-120 | 3회차: 마지막 말 뒤에 AI의 줄이 없으면 거절하기(하지 않음) | `docs/wiki/decisions/autonomous-start.md`의 "말로 맡기기" |
| `auto-handover/cross-review.md` | 121-123 | 4회차: 더한 낱말, 명령이 도는 사이의 취소 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", "한계" |
| `auto-handover/cross-review.md` | 124-130 | 채우지 않은 제안 표 | 옮기지 않음: 채우지 않은 틀뿐임 |
| `auto-handover-work/intent.md` | 1-8 | 제목, 상태, 한 장 요약 | `docs/wiki/architecture/autonomous-handover.md`의 "하던 브랜치 이어받기", "main의 도구로 시작하기", "도는 실행 뒤에 줄 서기". 기준은 `product/features/auto-handover-work/acceptance.json`에 남음 |
| `auto-handover-work/intent.md` | 9-12 | 먼저 승인된 기준을 다른 이름으로 두는 법 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때" |
| `auto-handover-work/intent.md` | 13-27 | 전체 기획의 절을 가리키는 줄 | 옮기지 않음: `auto-handover/intent.md`를 가리키기만 하고 그 줄들은 위에서 옮겼음 |
| `handover-by-number/intent.md` | 1-5 | 제목, 상태, 종류 | `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기". 사람이 검토하지 않은 결정이라고 그 쪽 앞에 있음 |
| `handover-by-number/intent.md` | 6-11 | 무엇이 잘못됐나, 원인 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일", `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `handover-by-number/intent.md` | 12-16 | 고침 1-2: hook은 대화에서 본 것만 적고 명령이 main에서 찾음 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `handover-by-number/intent.md` | 17-26 | main과 대화에 따라 맡고 빼는 표 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기" |
| `handover-by-number/intent.md` | 27-28 | 끝난 작업에 기대는 작업, 끝난 브랜치의 남은 커밋, 줄 선 작업 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기", `docs/wiki/architecture/autonomous-handover.md`의 "도는 실행 뒤에 줄 서기" |
| `handover-by-number/intent.md` | 29-30 | 고침 3-4: main에서 찾았다는 말, main을 받지 못했을 때 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `handover-by-number/intent.md` | 31-32 | 고침 5: 스킬이 main의 `TASKS.md`도 읽음 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `handover-by-number/intent.md` | 33-39 | 범위 밖 넷 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", "한계", `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `handover-by-number/intent.md` | 40-45 | AI가 정한 것 셋 | `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `handover-by-number/intent.md` | 46-48 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `handover-by-number/cross-review.md` | 1-11 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `handover-by-number/cross-review.md` | 12-32 | 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 37-46줄의 표에 있고 그 표를 옮겼음 |
| `handover-by-number/cross-review.md` | 33-38 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `handover-by-number/cross-review.md` | 39-40 | 제목이 다를 때, main을 받지 못했을 때 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `handover-by-number/cross-review.md` | 41-41 | hook과 명령 사이 파일의 호환(하지 않음) | 옮기지 않음: 한 번 읽고 지우는 파일이라 호환이 필요 없다는 판단으로, 남는 규칙이 없음. 그 파일은 `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기"에 있음 |
| `handover-by-number/cross-review.md` | 42-43 | "전부"와 스킬, main에서 끝난 작업 | `docs/wiki/architecture/autonomous-start.md`의 "말로 맡기기", `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기", "바뀐 결정" |
| `handover-by-number/cross-review.md` | 44-45 | 스킬을 확인하는 항목, 고치기 전에 실패하는 단계 | 옮기지 않음: 기준을 고친 기록이고 결과가 `product/features/handover-by-number/acceptance.json`에 있음. 다루는 페이지는 `docs/wiki/architecture/autonomous-start.md` |
| `handover-by-number/cross-review.md` | 46-47 | "전부"에 main에만 있는 작업 넣기 | `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `handover-by-number/cross-review.md` | 48-55 | 제안: 번호로 말한 것만 고치기 | `docs/wiki/decisions/autonomous-start.md`의 "번호로 맡긴 작업 찾기" |
| `leave-decisions/intent.md` | 1-7 | 제목, 상태, 인터뷰 생략 | `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leave-decisions/intent.md` | 8-12 | 한 장 요약 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기". 기준은 `product/features/leave-decisions/acceptance.json`에 남음 |
| `leave-decisions/intent.md` | 13-19 | 결정표: 작업만 빼기, 사람이 정할 작업 셋, 정해진 말, 예외 없음 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leave-decisions/intent.md` | 20-22 | 개수를 말하는 두 줄 | 옮기지 않음: 아래 절을 가리키기만 함 |
| `leave-decisions/intent.md` | 23-26 | 무엇이 잘못됐나 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `leave-decisions/intent.md` | 27-29 | 고침 1: `person-decides.mjs`, 폴더와 origin/main을 합쳐 봄 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기" |
| `leave-decisions/intent.md` | 30-31 | 고침 2-3: 빼는 때, 화면의 글, 남는 작업이 없을 때 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기" |
| `leave-decisions/intent.md` | 32-33 | 고침 4-5: 번호 없는 작업, 스킬과 기획 틀의 말 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기" |
| `leave-decisions/intent.md` | 34-41 | 범위 밖 다섯 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", "한계", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업". `add-task`는 뒤에 T-192가 막음 |
| `leave-decisions/intent.md` | 42-50 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `leave-decisions/intent.md` | 51-57 | AI가 정한 것 넷 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leave-decisions/intent.md` | 58-60 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `leave-decisions/cross-review.md` | 1-11 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `leave-decisions/cross-review.md` | 12-33 | 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 38-49줄의 표에 있고 그 표를 옮겼음 |
| `leave-decisions/cross-review.md` | 34-39 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `leave-decisions/cross-review.md` | 40-43 | 찾을 수 없는 작업, 두 `depends`, 확인이 남은 기능, 화면과 승인 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", "시작 승인", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leave-decisions/cross-review.md` | 44-44 | 도는 중의 `add-task` | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업". T-192에서 막음 |
| `leave-decisions/cross-review.md` | 45-50 | 읽을 수 없는 파일, origin/main, 제목 비교, 자율 작업의 표시, 기능의 모든 작업 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leave-decisions/cross-review.md` | 51-58 | 제안: `[decision]`과 `depends`만 보기 | `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leftover-tasks/intent.md` | 1-10 | 제목, 상태, 한 장 요약, 효과를 세는 때 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳", `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기". 기준은 `product/features/leftover-tasks/acceptance.json`에 남음 |
| `leftover-tasks/intent.md` | 11-18 | 무엇: 규칙, "실제로 생긴다"의 뜻, 보안의 예외 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳", `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기" |
| `leftover-tasks/intent.md` | 19-22 | 같은 규칙을 말하는 세 곳 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳", `docs/wiki/architecture/autonomous-review.md` |
| `leftover-tasks/intent.md` | 23-24 | 없어진 번호를 가리키던 글 고치기 | 옮기지 않음: 한 번 한 정리이고 끝났음. 규칙은 `docs/wiki/architecture/review.md`에 있음 |
| `leftover-tasks/intent.md` | 25-28 | 왜: 75개 가운데 57개 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일", `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기" |
| `leftover-tasks/intent.md` | 29-33 | 범위 밖 둘 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳", `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기" |
| `leftover-tasks/intent.md` | 34-39 | 용어, 결정의 제목 | 옮기지 않음: "없음"이라는 말뿐임 |
| `leftover-tasks/intent.md` | 40-40 | 목록을 43개로 정리 | `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기" |
| `leftover-tasks/intent.md` | 41-41 | 지웠다가 되살린 보안 작업 셋 | `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기", `docs/wiki/lessons/review.md` |
| `leftover-tasks/intent.md` | 42-43 | T-111과 T-126의 내용을 바꾼 까닭 | 옮기지 않음: 한 번 한 정리의 작업별 기록이고 결과가 `TASKS.md`에 있음. `gh`의 제한 시간은 `docs/wiki/architecture/autonomous-parallel.md`와 `docs/wiki/architecture/autonomous-merge-gate.md`에, 봉인이 기다리는 시간은 `docs/wiki/architecture/autonomous-resume.md`에 있음 |
| `leftover-tasks/intent.md` | 44-45 | 사람이 요청한 작업은 그대로 | `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기" |
| `leftover-tasks/intent.md` | 46-49 | AI가 정한 것: 남긴 것을 두는 곳 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳", `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기" |
| `leftover-tasks/intent.md` | 50-52 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `leftover-tasks/cross-review.md` | 1-11 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `leftover-tasks/cross-review.md` | 12-32 | 기획 검토의 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 37-47줄의 표에 있고 그 표를 옮겼음 |
| `leftover-tasks/cross-review.md` | 33-38 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `leftover-tasks/cross-review.md` | 39-39 | 단독 검토의 기록(하지 않음) | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳". 1명이면 제안 칸이 없다는 것은 `scripts/test/review.test.mjs`가 확인함 |
| `leftover-tasks/cross-review.md` | 40-40 | 목록 정리를 완료 기준으로(하지 않음) | 옮기지 않음: 한 번 하는 일이라 기준에 넣지 않았다는 판단이고 결과는 `product/features/leftover-tasks/progress.md`에 남음 |
| `leftover-tasks/cross-review.md` | 41-41 | "실제로 생긴다"의 뜻 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳" |
| `leftover-tasks/cross-review.md` | 42-42 | 없어진 번호를 합친 번호로 바꿈 | 옮기지 않음: 한 번 한 정리이고 끝났음 |
| `leftover-tasks/cross-review.md` | 43-45 | `fixPrompt`, 보안의 예외, 실제 출력으로 검사 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳", `docs/wiki/architecture/autonomous-review.md` |
| `leftover-tasks/cross-review.md` | 46-48 | 2주 뒤에 세기, 지운 보안 작업 | `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기", `docs/wiki/lessons/review.md` |
| `leftover-tasks/cross-review.md` | 49-56 | 제안: 규칙을 한 곳에 두기 | `docs/wiki/decisions/review.md`의 "남긴 것을 작업으로 적기" |
| `leftover-tasks/cross-review.md` | 57-68 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `leftover-tasks/cross-review.md` | 69-80 | 코드 검토의 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 85-97줄의 표에 있고 그 표를 옮겼음 |
| `leftover-tasks/cross-review.md` | 81-86 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `leftover-tasks/cross-review.md` | 87-88 | 지워진 보안 작업, 기록 양식의 보안 예외 | `docs/wiki/lessons/review.md`, `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳" |
| `leftover-tasks/cross-review.md` | 89-91 | 다시 쓴 작업의 글, 위키의 번호, T-126 | 옮기지 않음: `TASKS.md`와 위키의 글을 고친 기록이고 끝났음 |
| `leftover-tasks/cross-review.md` | 92-92 | 사람이 요청한 것의 예외 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳" |
| `leftover-tasks/cross-review.md` | 93-94 | T-111의 까닭, CHANGELOG | 옮기지 않음: `TASKS.md`와 `CHANGELOG.md`의 글을 고친 기록이고 끝났음 |
| `leftover-tasks/cross-review.md` | 95-95 | 어느 파일에도 적지 않는다는 범위 | `docs/wiki/architecture/review.md`의 "남긴 것을 적는 곳" |
| `leftover-tasks/cross-review.md` | 96-98 | T-196과 T-132의 글 | 옮기지 않음: `TASKS.md`의 글을 고친 기록이고 끝났음 |
| `leftover-tasks/cross-review.md` | 99-105 | 채우지 않은 제안 표 | 옮기지 않음: 채우지 않은 틀뿐임 |
| `leftover-tasks-red-tests/intent.md` | 1-11 | 제목, 상태, 한 장 요약 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때". 기준은 `product/features/leftover-tasks-red-tests/acceptance.json`에 남음 |
| `leftover-tasks-red-tests/intent.md` | 12-20 | 실패한 테스트 셋과 까닭 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때" |
| `leftover-tasks-red-tests/intent.md` | 21-22 | 17.6초 걸려 16초 제한을 넘긴 것 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때" |
| `leftover-tasks-red-tests/intent.md` | 23-27 | 고침 셋 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때" |
| `leader-gaps/intent.md` | 1-12 | 제목, 상태, 한 장 요약 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기". 기준은 `product/features/leader-gaps/acceptance.json`에 남음 |
| `leader-gaps/intent.md` | 13-16 | 결정표: `add-task`를 같은 함수로 봄, 거절할 때 하는 말 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leader-gaps/intent.md` | 17-18 | 결정표: CRLF, `depends`에 붙은 글 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업", `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `leader-gaps/intent.md` | 19-20 | 결정표: `risky:` 줄 안내 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/architecture/autonomous-review.md` |
| `leader-gaps/intent.md` | 21-23 | 개수를 말하는 두 줄 | 옮기지 않음: 아래 절을 가리키기만 함 |
| `leader-gaps/intent.md` | 24-30 | 무엇이 잘못됐나 넷 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `leader-gaps/intent.md` | 31-38 | 범위 밖 다섯 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", "한계", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leader-gaps/intent.md` | 39-46 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `leader-gaps/intent.md` | 47-51 | AI가 정한 것 셋 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `leader-gaps/intent.md` | 52-55 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `leader-gaps/cross-review.md` | 1-11 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `leader-gaps/cross-review.md` | 12-31 | 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 36-49줄의 표에 있고 그 표를 옮겼음 |
| `leader-gaps/cross-review.md` | 32-37 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `leader-gaps/cross-review.md` | 38-40 | `확인 못 함` 안내, 숨은 문자, origin/main이 없을 때 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업", "바뀐 결정" |
| `leader-gaps/cross-review.md` | 41-41 | `risky:` 요약의 말 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기" |
| `leader-gaps/cross-review.md` | 42-45 | 꼬리표만 다른 제목, 실행기의 판단, 보안 세부, 거절이 보이는 곳 | `docs/wiki/architecture/autonomous-start.md`의 "사람이 정할 작업 빼기", "한계", `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업", `docs/wiki/architecture/autonomous-review.md` |
| `leader-gaps/cross-review.md` | 46-46 | `files`에 문서 더하기 | 옮기지 않음: 기획의 파일 목록을 고친 기록임 |
| `leader-gaps/cross-review.md` | 47-48 | U+2028과 CR, 이름이 섞인 `depends` | `docs/wiki/architecture/autonomous-start.md`의 "한계" |
| `leader-gaps/cross-review.md` | 49-50 | 테스트 개수의 하한 | 옮기지 않음: 기준을 고친 기록이고 결과가 `product/features/leader-gaps/acceptance.json`에 있음 |
| `leader-gaps/cross-review.md` | 51-58 | 제안: 글이 붙은 `depends`를 거절하기 | `docs/wiki/decisions/autonomous-start.md`의 "사람이 정할 작업" |
| `auto-language/intent.md` | 1-10 | 제목, 계기, 한 장 요약 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/lessons/autonomous-start.md`의 "겪은 일". 기준은 `product/features/auto-language/acceptance.json`에 남음 |
| `auto-language/intent.md` | 11-13 | 결정표: 범위 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-language/intent.md` | 14-14 | 결정표: 시작 질문의 짝 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `auto-language/intent.md` | 15-17 | 결정표: 실행의 언어, 기본값 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-language/intent.md` | 18-25 | 무엇: 글 표 하나. 왜 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `auto-language/intent.md` | 26-28 | 범위 밖: 이미 영어인 기술 글 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-language/intent.md` | 29-32 | 범위 밖: 검토자 줄 확인, 기록 표시 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문". 뒤에 T-032와 T-038에서 함 |
| `auto-language/intent.md` | 33-40 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `auto-language/intent.md` | 41-45 | AI가 정한 것: 기록 표시와 줄머리에서만 읽기, 리더만 읽는 글은 영어 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시", "바뀐 결정" |
| `auto-language/intent.md` | 46-48 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-language/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문". 그때 고칠 파일의 목록은 옮기지 않음 |
| `auto-language/questions.md` | 5-6 | 질문 1-2: 범위, 시작 질문 | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시", `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `auto-language/questions.md` | 7-7 | 질문 3: 기록 표시 | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시", "바뀐 결정", `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문" |
| `auto-language/questions.md` | 8-9 | 질문 4-5: 언어를 고르는 때, 기본값 | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시", `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문" |
| `auto-language/cross-review.md` | 1-14 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-language/cross-review.md` | 15-20 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `auto-language/cross-review.md` | 21-21 | 대표 문구 견주기 | `docs/wiki/lessons/autonomous-start.md`의 "시험을 쓸 때" |
| `auto-language/cross-review.md` | 22-22 | ko 항목 더하기(하지 않음) | 옮기지 않음: 새 항목은 구현 전에 실패해야 한다는 규칙(`docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준")을 따른 것임 |
| `auto-language/cross-review.md` | 23-24 | 스킬의 한국어 틀, 맞지 않는 질문의 안내 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `auto-language/cross-review.md` | 25-27 | 실행기의 글, 못 본 것 줄, 설정이 바뀔 때 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-language/cross-review.md` | 28-29 | 기록 표시를 되돌리기 어려운 결정으로 볼까, `by 자율 작업` | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시", "바뀐 결정" |
| `auto-language/cross-review.md` | 30-31 | 제안: 이유를 코드로 저장하기 | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-author-marker/intent.md` | 1-10 | 제목, 계기, 한 장 요약 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문". 기준은 `product/features/auto-author-marker/acceptance.json`에 남음 |
| `auto-author-marker/intent.md` | 11-14 | 결정표: 세 언어의 이름, 이름만 바꾸기 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-author-marker/intent.md` | 15-16 | 결정표: 읽는 법, 읽는 자리 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-author-marker/intent.md` | 17-19 | 결정표: 언어, 이미 적힌 기록 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-author-marker/intent.md` | 20-22 | 아래 절을 가리키는 두 줄 | 옮기지 않음: 가리키기만 함 |
| `auto-author-marker/intent.md` | 23-26 | 무엇: 글 표의 한 칸, `leaderPrompt`와 `taskFacts` | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문" |
| `auto-author-marker/intent.md` | 27-30 | 왜 | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시", `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `auto-author-marker/intent.md` | 31-36 | 범위 밖 셋 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-author-marker/intent.md` | 37-44 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `auto-author-marker/intent.md` | 45-51 | 이 저장소의 기록은 한국어로, 되돌리기 어려운 결정 | 옮기지 않음: 그 작업의 기록을 적는 법이고, 언어를 고르는 규칙은 `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문"에 있음 |
| `auto-author-marker/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문" |
| `auto-author-marker/questions.md` | 5-8 | 질문 넷: 말, 바꾸는 범위, 읽는 법, 이미 적힌 기록 | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시", `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문" |
| `auto-author-marker/cross-review.md` | 1-14 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-author-marker/cross-review.md` | 15-20 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `auto-author-marker/cross-review.md` | 21-22 | 전각 쌍점, 표시를 인용한 사람의 결정 | `docs/wiki/architecture/autonomous-report.md`의 "글의 언어와 PR 본문", `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-author-marker/cross-review.md` | 23-26 | 기준에 더한 단계, 함께 고칠 문서 | 옮기지 않음: 기준과 파일 목록을 고친 기록이고 결과가 `product/features/auto-author-marker/acceptance.json`에 있음 |
| `auto-author-marker/cross-review.md` | 27-28 | 제안: 언어와 상관없는 `(by pmx-auto)` | `docs/wiki/decisions/autonomous-start.md`의 "글의 언어와 기록 표시" |
| `auto-finish-notice/intent.md` | 1-8 | 제목, 상태, 무엇 | `docs/wiki/architecture/autonomous-report.md`의 "끝을 알리기". 기준은 `product/features/auto-finish-notice/acceptance.json`에 남음 |
| `auto-finish-notice/intent.md` | 9-9 | 컴퓨터 기본 알림 | `docs/wiki/architecture/autonomous-report.md`의 "끝을 알리기", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `auto-finish-notice/intent.md` | 10-10 | 창의 완료 안내, `resume`을 모델에게 넘기기 | `docs/wiki/architecture/autonomous-report.md`의 "끝을 알리기", `docs/wiki/architecture/autonomous-runner.md`의 "누가 무엇을 하나" |
| `auto-finish-notice/intent.md` | 11-12 | 창을 다시 열 때 | `docs/wiki/architecture/autonomous-report.md`의 "끝을 알리기" |
| `auto-finish-notice/intent.md` | 13-15 | 왜: 끝난 것을 모르고 기다림, 꺼진 실행이 "도는 중" | `docs/wiki/lessons/autonomous-work.md`, `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `auto-finish-notice/intent.md` | 16-18 | 범위 밖 셋 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `auto-finish-notice/intent.md` | 19-23 | AI가 정한 것: 사용 한도일 때, 알림 앱 이름 | `docs/wiki/architecture/autonomous-report.md`의 "끝을 알리기", "한계" |
| `auto-finish-notice/intent.md` | 24-26 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-fast/intent.md` | 1-10 | 제목, 계기, 한 장 요약 | `docs/wiki/lessons/autonomous-work.md`, `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". 기준은 `product/features/auto-fast/acceptance.json`에 남음 |
| `auto-fast/intent.md` | 11-14 | 무엇: 다른 문서를 가리킴 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". 결정과 이유는 `docs/adr/0018` |
| `auto-fast/intent.md` | 15-19 | 범위 밖: 다음 PR에서 할 일, 실제 시간 재기 | 옮기지 않음: 그때의 다음 일이고 남는 규칙이 없음. 지금의 절차는 `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-fast/intent.md` | 20-25 | AI가 정한 가정: 작은 작업의 기준, `ciJudges` | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-fast/intent.md` | 26-29 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `auto-fast/cross-review.md` | 1-10 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-fast/cross-review.md` | 11-14 | 판단표의 머리 | 옮기지 않음: 표의 틀뿐임 |
| `auto-fast/cross-review.md` | 15-16 | 옮긴 파일과 한글 경로 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-fast/cross-review.md` | 17-18 | 검토를 생략할 수 있는 파일, 긴 테스트 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/policy/autonomous-merge.md`의 "검토자 수" |
| `auto-fast/cross-review.md` | 19-19 | 조회 실패는 다시 묻기 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-fast/cross-review.md` | 20-20 | 재개하면 고치기를 한 번 더 하던 것 | 옮기지 않음: 이미 고침(`scripts/test/runner-files.test.mjs`) |
| `auto-fast/cross-review.md` | 21-24 | 미룬 지적, 판정에 쓴 값, `judgedByCi`, 하위 프로젝트의 Stop hook | 옮기지 않음: 이미 고침. 코드의 `judgedByCi`와 `scripts/test/auto-fast.test.mjs`에 있고, 쓰는 법은 `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-without-protection/intent.md` | 1-7 | 제목, 상태, 계기 | `docs/wiki/lessons/autonomous-work.md`, `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI". 결정은 `docs/adr/0033` |
| `auto-without-protection/intent.md` | 8-13 | 한 장 요약 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". 기준은 `product/features/auto-without-protection/acceptance.json`에 남음 |
| `auto-without-protection/intent.md` | 14-19 | 결정표: `?`로 보이기, CI를 기다리지 않기, 그래도 기다리는 때, 병합 뒤 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI". 원문은 `docs/adr/0033` |
| `auto-without-protection/intent.md` | 20-24 | 결정표: 빠진 검사, 병합하지 않은 커밋, pre-push, 시작 화면 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/architecture/autonomous-report.md`의 "보고서의 차례", `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI" |
| `auto-without-protection/intent.md` | 25-28 | 아래 절을 가리키는 세 줄 | 옮기지 않음: 가리키기만 함 |
| `auto-without-protection/intent.md` | 29-35 | 확인한 것: 보호 규칙이 없을 때 기다릴 검사의 이름 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-without-protection/intent.md` | 36-43 | 확인한 것: pre-push, `pmx-init --github`의 규칙, 읽지 못한 설정, 준비 확인을 보는 곳, 요금제 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", "main 보호 규칙", `docs/wiki/architecture/github-setup.md`. 틀렸던 표시는 이미 고침(`scripts/test/auto-without-protection.test.mjs`) |
| `auto-without-protection/intent.md` | 44-58 | GitHub의 답에 따른 표시와 안내 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙" |
| `auto-without-protection/intent.md` | 59-61 | 고정 검사가 통과하면 기다리지 않기, 필수 검사의 거절 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-without-protection/intent.md` | 62-62 | 병합 뒤 main의 CI를 이름으로 봄 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-without-protection/intent.md` | 63-68 | pre-push, 알아 둘 것, 보고서의 커밋, 시작 로그, 푸시하지 않은 저장소 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/architecture/autonomous-report.md`의 "보고서의 차례" |
| `auto-without-protection/intent.md` | 69-72 | 왜 | `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI". 원문은 `docs/adr/0033` |
| `auto-without-protection/intent.md` | 73-76 | 그대로 두는 것 | `docs/wiki/features/autonomous-work.md`의 "지금 동작", "쓸 수 없거나 조심할 때". 정책은 `docs/adr/0033` |
| `auto-without-protection/intent.md` | 77-80 | 남는 위험: 이 컴퓨터의 git 로그인 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙". 뒤에 T-093이 리더에게서 로그인을 뺌(`docs/adr/0041`) |
| `auto-without-protection/intent.md` | 81-82 | 남는 위험: 리눅스에서만 실패하는 변경 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈" |
| `auto-without-protection/intent.md` | 83-87 | 범위 밖: 다른 작업에서 할 일 | 옮기지 않음: T-145, T-146, T-138에서 끝남. 지금 동작은 `docs/wiki/architecture/github-setup.md`와 `docs/wiki/architecture/autonomous-start.md`의 "켜는 질문" |
| `auto-without-protection/intent.md` | 88-91 | 검토 뒤에 바뀐 것 | `docs/wiki/decisions/autonomous-start.md`의 "바뀐 결정" |
| `auto-without-protection/intent.md` | 92-97 | 함께 고칠 기준의 글, 용어 | 옮기지 않음: 한 번 고친 글이고 끝났음. 대신하는 관계는 `docs/adr/0033`에 있음 |
| `auto-without-protection/intent.md` | 98-101 | 규칙을 바꾸는 명령은 사람이 침 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙" |
| `auto-without-protection/intent.md` | 102-106 | AI가 정한 것: 요금제 제한을 알아보는 글, 붙여 넣을 명령 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙" |
| `auto-without-protection/intent.md` | 107-109 | 되돌리기 어려운 결정 | `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI". 원문은 `docs/adr/0033` |
| `auto-without-protection/cross-review.md` | 1-15 | 기획 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-without-protection/cross-review.md` | 16-21 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `auto-without-protection/cross-review.md` | 22-24 | 빠진 규칙과 정해진 검사 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI" |
| `auto-without-protection/cross-review.md` | 25-27 | 기다릴 이름이 없을 때, 이름 고정, main CI | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `auto-without-protection/cross-review.md` | 28-30 | 붙여 넣을 명령, 두 API, pre-push | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙" |
| `auto-without-protection/cross-review.md` | 31-31 | 결정 기록 | `docs/adr/0033` |
| `auto-without-protection/cross-review.md` | 32-34 | 시작 로그, 실패하는 단계, 병합하지 않은 커밋 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/architecture/autonomous-report.md`의 "보고서의 차례" |
| `auto-without-protection/cross-review.md` | 35-36 | `git push --dry-run`(하지 않음) | 옮기지 않음: T-093이 확인할 일로 넘겼고 거기서 끝남(`docs/adr/0041`) |
| `auto-without-protection/cross-review.md` | 37-46 | 제안 셋: 두 단계로 나누기, GitHub의 답을 그대로 보이기, 푸시하지 않은 저장소 | `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI". 나누는 차례는 그 작업에서 끝남 |
| `auto-without-protection/cross-review.md` | 47-61 | 코드 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `auto-without-protection/cross-review.md` | 62-67 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `auto-without-protection/cross-review.md` | 68-69 | `MAIN_OK`, 답을 받지 못한 자기 병합 | `docs/wiki/lessons/autonomous-start.md`의 "고칠 때 지킬 것", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙" |
| `auto-without-protection/cross-review.md` | 70-70 | 따옴표를 쓴 검사 이름 | 옮기지 않음: 이미 고침(`scripts/test/auto-without-protection.test.mjs`) |
| `auto-without-protection/cross-review.md` | 71-73 | CI와 상관없는 거절, 이름이 없는 CI, 병합하는 브랜치 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/architecture/autonomous-start.md`의 "main 보호 규칙", `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI" |
| `auto-without-protection/cross-review.md` | 74-78 | 더한 테스트, 디스크 검사, 주석 | 옮기지 않음: 이미 고침(`scripts/test/auto-without-protection.test.mjs`). 디스크 검사는 시험용 입구를 만들지 않는다는 판단임 |
| `auto-without-protection/cross-review.md` | 79-85 | 제안: 시작 때 읽은 규칙으로 미리 기다리기 | `docs/wiki/decisions/autonomous-start.md`의 "보호 규칙과 CI" |
| `auto-without-protection/cross-review.md` | 86-86 | 제안: 판정을 `rounds()` 밖으로 | 옮기지 않음: 그때의 코드 모양에 대한 판단이고, 그 뒤 실행기를 파일로 나눔(`docs/wiki/architecture/autonomous-runner.md`) |
| `public-report-words/intent.md` | 1-12 | 제목, 상태, 한 장 요약 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것". 기준은 `product/features/public-report-words/acceptance.json`에 남음 |
| `public-report-words/intent.md` | 13-16 | 결정표: 폴더 이름, 이 컴퓨터에 남는 것 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", `docs/wiki/architecture/autonomous-judging.md`, `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/intent.md` | 17-17 | 결정표: 머지된 작업의 보안 지적 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/intent.md` | 18-18 | 결정표: `gh`의 제한 시간 | `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/intent.md` | 19-19 | 결정표: 머지를 청한 `gh`가 끊김 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "답이 없는 머지", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/intent.md` | 20-20 | 결정표: 이슈를 만들던 `gh`가 끊김 | `docs/wiki/architecture/autonomous-report.md`의 "이슈 만들기" |
| `public-report-words/intent.md` | 21-22 | 결정표: 가린 것을 알리기 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것" |
| `public-report-words/intent.md` | 23-25 | 개수를 말하는 두 줄 | 옮기지 않음: 아래 절을 가리키기만 함 |
| `public-report-words/intent.md` | 26-31 | 무엇이 잘못됐나 셋 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `public-report-words/intent.md` | 32-36 | 고침 1-3 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", `docs/wiki/architecture/autonomous-judging.md` |
| `public-report-words/intent.md` | 37-40 | 고침 4-6: 한 함수, 머지, `readCi` | `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길", `docs/wiki/architecture/autonomous-merge-gate.md`의 "답이 없는 머지" |
| `public-report-words/intent.md` | 41-45 | 범위 밖: PR 글, 도구의 폴더 이름, 고쳤는지의 기록 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", "한계", `docs/wiki/architecture/autonomous-judging.md`, `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/intent.md` | 46-48 | 범위 밖: 정지와 함께 끊기, 자율 작업 밖의 `gh` | `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/intent.md` | 49-56 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `public-report-words/intent.md` | 57-61 | AI가 정한 것: 더 늦게 된 머지, 결정 기록 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "확인하지 않은 것과 남은 틈". 결정을 위키에 적는다는 것은 `docs/wiki/decisions/autonomous-start.md`가 그 결과임 |
| `public-report-words/intent.md` | 62-64 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `public-report-words/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것" |
| `public-report-words/questions.md` | 5-9 | 질문 1: 폴더 이름을 어디서 지우나 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서", `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것" |
| `public-report-words/questions.md` | 10-14 | 질문 2: 언제 가리나 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/questions.md` | 15-18 | 질문 3: 답하지 않는 `gh` | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/questions.md` | 19-21 | 질문 4: 머지를 청한 `gh` | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서", `docs/wiki/architecture/autonomous-merge-gate.md`의 "답이 없는 머지" |
| `public-report-words/cross-review.md` | 1-11 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `public-report-words/cross-review.md` | 12-32 | 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 37-49줄의 표에 있고 그 표를 옮겼음 |
| `public-report-words/cross-review.md` | 33-38 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `public-report-words/cross-review.md` | 39-40 | 지울 폴더 이름의 범위, 지적이 섞인 경우 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것" |
| `public-report-words/cross-review.md` | 41-42 | 머지를 모를 때, 정지까지의 상한 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "답이 없는 머지", "확인하지 않은 것과 남은 틈", `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길" |
| `public-report-words/cross-review.md` | 43-43 | 로그에 남는 비밀 값 | `docs/wiki/architecture/autonomous-judging.md` |
| `public-report-words/cross-review.md` | 44-45 | SIGTERM을 무시하는 `gh`, 빈 까닭 | `docs/wiki/architecture/autonomous-parallel.md`의 "실행기가 origin에 닿는 길", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/cross-review.md` | 46-46 | 맞는 테스트가 없어도 통과하는 명령 | 옮기지 않음: 첫 커밋의 실패 확인과 테스트 수 비교가 이미 막는다는 판단이고 그 규칙은 `docs/wiki/architecture/autonomous-merge-gate.md`의 "완료 기준"에 있음 |
| `public-report-words/cross-review.md` | 47-49 | 끊긴 이슈 만들기, 검토 전의 PR 글, 늘 가릴지 | `docs/wiki/architecture/autonomous-report.md`의 "이슈 만들기", "한계", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `public-report-words/cross-review.md` | 50-58 | 제안: 고정된 문구만 싣기 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `report-gaps/intent.md` | 1-12 | 제목, 계기, 한 장 요약 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업". 기준은 `product/features/report-gaps/acceptance.json`에 남음 |
| `report-gaps/intent.md` | 13-16 | 결정표: CI에서 실패한 테스트 이름, 이름을 쓰는 곳 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `report-gaps/intent.md` | 17-18 | 결정표: 최종 점검의 audit 실패, 끝나지 않은 작업 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `report-gaps/intent.md` | 19-20 | 결정표: 되돌리기 안내 | `docs/wiki/architecture/autonomous-report.md`의 "길이와 되돌리기", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `report-gaps/intent.md` | 21-23 | 아래 절을 가리키는 두 줄 | 옮기지 않음: 가리키기만 함 |
| `report-gaps/intent.md` | 24-33 | 무엇: 파일마다 하는 일 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `report-gaps/intent.md` | 34-37 | 왜 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `report-gaps/intent.md` | 38-40 | 범위 밖: main의 CI가 실패했을 때의 이름 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "한계", `docs/wiki/architecture/autonomous-report.md`의 "한계" |
| `report-gaps/intent.md` | 41-44 | 범위 밖: 리더의 글, 이름을 뽑는 법, 증거 남기기, 잘리는 길이 | 옮기지 않음: 리더는 실패한 로그의 끝을 받고 증거는 CI 링크에서 받을 수 있어 하지 않은 일임. 이름을 뽑는 법은 T-044, 보고서의 차례는 `docs/wiki/architecture/autonomous-report.md`에 있음 |
| `report-gaps/intent.md` | 45-46 | 범위 밖: 푼 크기의 제한 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `report-gaps/intent.md` | 47-54 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `report-gaps/intent.md` | 55-57 | AI가 정한 것: 여러 `result.json`을 합침 | 옮기지 않음: 코드에서 바로 보이는 세부임(`scripts/lib/auto/ci.mjs`의 `mergedChecks`). 증거를 읽는 법은 `docs/wiki/architecture/autonomous-merge-gate.md`에 있음 |
| `report-gaps/intent.md` | 58-58 | AI가 정한 것: 받는 크기와 답이 없을 때 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". `result.json` 하나의 크기는 코드(`scripts/lib/auto/check-logs.mjs`)에만 있음 |
| `report-gaps/intent.md` | 59-59 | AI가 정한 것: 6개와 600자 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", "길이와 되돌리기" |
| `report-gaps/intent.md` | 60-62 | AI가 정한 것: 보안 내용을 받은 실행, 단정하지 않는 말, 링크 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", "실패한 검사, CI, 끝나지 않은 작업" |
| `report-gaps/intent.md` | 63-66 | AI가 정한 것: 비밀 값 모양의 이름, 까닭의 로그, 시작한 작업의 뜻 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", "이슈 만들기", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `report-gaps/intent.md` | 67-69 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `report-gaps/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업" |
| `report-gaps/questions.md` | 5-8 | 질문 넷 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서", `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", "길이와 되돌리기" |
| `report-gaps/cross-review.md` | 1-13 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `report-gaps/cross-review.md` | 14-50 | 의견 | 옮기지 않음: 의견의 글임. 의견마다의 판단은 55-71줄의 표에 있고 그 표를 옮겼음 |
| `report-gaps/cross-review.md` | 51-56 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `report-gaps/cross-review.md` | 57-61 | 한 증거만 없을 때, 링크, PR 없는 작업, 돌지 못한 audit, 안내의 자리 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", "길이와 되돌리기", `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그" |
| `report-gaps/cross-review.md` | 62-62 | 푼 크기의 제한(하지 않음) | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `report-gaps/cross-review.md` | 63-69 | 까닭의 로그, 이름 없는 증거, audit 글, 실행 번호, 답 없는 다운로드, 비밀 값 모양 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", "이슈 만들기", "공개 이슈에 싣지 않는 것", `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차" |
| `report-gaps/cross-review.md` | 70-70 | 빈 통과 | 옮기지 않음: 기준마다 테스트를 둔 기록이고 결과가 `product/features/report-gaps/acceptance.json`에 있음 |
| `report-gaps/cross-review.md` | 71-72 | 먼저 머지된 PR의 안내 | `docs/wiki/architecture/autonomous-report.md`의 "길이와 되돌리기" |
| `report-gaps/cross-review.md` | 73-80 | 제안: 이름 없이 링크만 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `failed-checks-report/intent.md` | 1-12 | 제목, 계기, 한 장 요약 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업". 기준은 `product/features/failed-checks-report/acceptance.json`에 남음 |
| `failed-checks-report/intent.md` | 13-16 | 결정표: 보고서의 길이, 빠진 것 알리기 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", "길이와 되돌리기", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `failed-checks-report/intent.md` | 17-18 | 결정표: 멈춘 작업, 이미 통과한 옛 실패 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `failed-checks-report/intent.md` | 19-19 | 결정표: 최종 점검의 로그 폴더 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `failed-checks-report/intent.md` | 20-24 | 결정표: 공개 규칙 하나 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", `docs/wiki/lessons/autonomous-start.md`의 "고칠 때 지킬 것" |
| `failed-checks-report/intent.md` | 25-27 | 보안 지적 2건 | 옮기지 않음: 이미 고침. 확인은 `scripts/test/auto-check-logs.test.mjs`에 있고 내용은 공개하지 않기로 함 |
| `failed-checks-report/intent.md` | 28-33 | 무엇: 파일마다 하는 일 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업", `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그" |
| `failed-checks-report/intent.md` | 34-37 | 왜 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `failed-checks-report/intent.md` | 38-45 | 범위 밖 다섯 | `docs/wiki/architecture/autonomous-report.md`의 "한계", `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서", "바뀐 결정". CI의 이름과 멈춘 작업은 T-080에서, 최종 점검의 자리는 T-254에서 함 |
| `failed-checks-report/intent.md` | 46-53 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `failed-checks-report/intent.md` | 54-58 | AI가 정한 것: 600자, `todo`로 돌아간 작업 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서", `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업" |
| `failed-checks-report/intent.md` | 59-61 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `failed-checks-report/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그", `docs/wiki/architecture/autonomous-report.md`의 "길이와 되돌리기" |
| `failed-checks-report/questions.md` | 5-8 | 질문 1-4 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서", `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업" |
| `failed-checks-report/questions.md` | 9-9 | 질문 5: 최종 점검의 로그 폴더 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서", `docs/wiki/architecture/autonomous-sessions.md`의 "통과하지 못한 고정 검사의 로그" |
| `failed-checks-report/cross-review.md` | 1-15 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `failed-checks-report/cross-review.md` | 16-21 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `failed-checks-report/cross-review.md` | 22-22 | 보안 지적 2건의 항목 나누기 | 옮기지 않음: 이미 고침. 확인은 `scripts/test/auto-check-logs.test.mjs` |
| `failed-checks-report/cross-review.md` | 23-25 | 공개 규칙, 이미 통과한 실패, 다시 실패한 경우 | `docs/wiki/architecture/autonomous-report.md`의 "공개 이슈에 싣지 않는 것", "실패한 검사, CI, 끝나지 않은 작업" |
| `failed-checks-report/cross-review.md` | 26-26 | CI만으로 판정한 통과 | `docs/wiki/decisions/autonomous-start.md`의 "알림과 보고서" |
| `failed-checks-report/cross-review.md` | 27-27 | 남기지 못한 로그, 빠진 테스트의 수 | `docs/wiki/architecture/autonomous-report.md`의 "실패한 검사, CI, 끝나지 않은 작업" |
| `failed-checks-report/cross-review.md` | 28-31 | 기준의 단계, 이름 뽑기, 보안 내용의 범위 | 옮기지 않음: 기준을 고친 기록이고 결과가 `product/features/failed-checks-report/acceptance.json`에 있음 |
| `failed-checks-report/cross-review.md` | 32-41 | 제안 둘: 최종 점검을 앞으로, 실패 없는 멈춘 작업도 | `docs/wiki/decisions/autonomous-start.md`의 "바뀐 결정", `docs/wiki/architecture/autonomous-report.md`의 "보고서의 차례", "실패한 검사, CI, 끝나지 않은 작업" |
| `start-binding/intent.md` | 1-10 | 제목, 계기, 한 장 요약 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", `docs/wiki/lessons/autonomous-start.md`의 "겪은 일". 기준은 `product/features/start-binding/acceptance.json`에 남음 |
| `start-binding/intent.md` | 11-15 | 결정표: 견주는 것, 준비 줄, 작업의 이유 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", `docs/wiki/decisions/autonomous-start.md`의 "시작 화면" |
| `start-binding/intent.md` | 16-17 | 결정표: 숨은 글자, 질문 수 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `start-binding/intent.md` | 18-20 | 결정표: 어긋날 때, 저장된 화면이 없을 때 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", `docs/wiki/decisions/autonomous-start.md`의 "시작 화면" |
| `start-binding/intent.md` | 21-24 | 무엇: 고칠 파일 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `start-binding/intent.md` | 25-28 | 왜 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", `docs/wiki/lessons/autonomous-start.md`의 "겪은 일" |
| `start-binding/intent.md` | 29-33 | 범위 밖: 뜻이 맞는지, 선택지 설명 | `docs/wiki/architecture/autonomous-start.md`의 "한계", `docs/wiki/decisions/autonomous-start.md`의 "시작 화면" |
| `start-binding/intent.md` | 34-35 | 범위 밖: 화면이 뜨기 전에 막기 | `docs/wiki/decisions/autonomous-start.md`의 "시작 화면". T-039는 2026-12-22에 사람이 지우게 함 |
| `start-binding/intent.md` | 36-43 | 용어, 결정 | 옮기지 않음: "위 표와 같음"이라는 말뿐이고 표는 옮겼음 |
| `start-binding/intent.md` | 44-48 | AI가 정한 것: 이유가 없는 작업, 두 번 어긋날 때 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인", `docs/wiki/decisions/autonomous-start.md`의 "시작 화면" |
| `start-binding/intent.md` | 49-51 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `start-binding/questions.md` | 1-6 | 배경, 실제 기록 9번 | `docs/wiki/lessons/autonomous-start.md`의 "겪은 일", `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `start-binding/questions.md` | 7-9 | 질문 1-3: 무엇을 견줄지, 이유, 선택지 설명 | `docs/wiki/decisions/autonomous-start.md`의 "시작 화면" |
| `start-binding/questions.md` | 10-11 | 질문 4-5: 어긋났을 때, 옛 준비 기록 | `docs/wiki/decisions/autonomous-start.md`의 "시작 화면", `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `start-binding/cross-review.md` | 1-14 | 검토의 자리 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `start-binding/cross-review.md` | 15-20 | 판단표의 머리와 설명 | 옮기지 않음: 표의 틀뿐임 |
| `start-binding/cross-review.md` | 21-21 | 기존 테스트와의 충돌 | 옮기지 않음: 그때 고친 테스트의 기록이고 `scripts/test/auto-language.test.mjs`에 있음 |
| `start-binding/cross-review.md` | 22-25 | 숨은 글자, 준비 줄, 질문 수, 사람에게 바로 알리기 | `docs/wiki/architecture/autonomous-start.md`의 "시작 승인" |
| `start-binding/cross-review.md` | 26-26 | 번호 없는 작업의 `t1`(하지 않음) | 옮기지 않음: 화면의 순서 번호와 같아 바꿀 것이 없다는 판단임 |
| `start-binding/cross-review.md` | 27-27 | 고칠 문서 | 옮기지 않음: 기획의 파일 목록을 고친 기록임 |
| `start-binding/cross-review.md` | 28-29 | 제안: 화면이 뜨기 전에 막기 | `docs/wiki/decisions/autonomous-start.md`의 "시작 화면". T-039는 2026-12-22에 사람이 지우게 함 |
