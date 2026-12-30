# 옮긴 기록(wiki-plans-check-speed)

원본(`product/features/`의 38개 파일, 커밋 f3fddf00)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 검사의 제한(1200초에서 40분), 설치의 제한을 두는 곳, 설치가 실패한 증명의 판정, 빌드 결과에서 가져오는 것, 테스트를 이름순으로 나누던 것, 고정 검사가 동기이던 것.
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)만 적힌 것은 이미 거기에 있어 다시 쓰지 않았다.
- `test-gaps`와 `main-ci-busy`에는 기획서가 없었다. 남는 `progress.md`에서 배운 것만 `docs/wiki/lessons/check-speed.md`에 옮겼다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `cut-with-children/intent.md` | 1-5 | 제목, 계기, 인터뷰 생략 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `cut-with-children/intent.md` | 6-10 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/check-proof.md`의 "끊기", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기". 기준은 `product/features/cut-with-children/acceptance.json`에 남음 |
| `cut-with-children/intent.md` | 11-16 | 끊는 방법, 출력을 잡은 손자 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나"와 앞 절, `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `cut-with-children/intent.md` | 17-18 | 끊긴 증명과 끊긴 claude의 판정 | `docs/wiki/architecture/check-proof.md`의 "끊기", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `cut-with-children/intent.md` | 19-24 | 남은 프로세스, 남은 경우, 셸, SIGKILL까지의 틈, 정지, 밖에서 끊길 때 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기", `docs/wiki/architecture/check-proof.md`의 "끊기", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `cut-with-children/intent.md` | 25-28 | run.mjs의 묶음과 신호 함수 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나" |
| `cut-with-children/intent.md` | 29-29 | 증명을 묶음으로 띄우기, not run, 제한 줄이기 | `docs/wiki/architecture/check-proof.md`의 "끊기". 그때 바꾼 함수의 모양과 테스트 수는 옮기지 않음: 코드에 있음 |
| `cut-with-children/intent.md` | 30-31 | runClaude의 끊기, 옵션, leader-cut, 함께 바뀌는 세션 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `cut-with-children/intent.md` | 32-36 | 왜 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `cut-with-children/intent.md` | 37-40 | 범위 밖: 출력을 잡지 않은 배경 프로세스, index.lock | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기"(뒤의 T-210이 남은 명령을 끝냄), `docs/wiki/architecture/autonomous-sessions.md`의 "한계", `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `cut-with-children/intent.md` | 41-41 | worktree-deps의 제한 없음 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기". 그 뒤 제한이 생김 |
| `cut-with-children/intent.md` | 42-42 | 증명의 무활동 끊기 없음 | `docs/wiki/architecture/check-proof.md`의 "끊기", `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `cut-with-children/intent.md` | 43-43 | 컴퓨터 알림 | 옮기지 않음: 바뀐 것이 없다는 말뿐임 |
| `cut-with-children/intent.md` | 44-45 | 남을 수 있는 프로세스 | `docs/wiki/architecture/check-commands.md`의 "한계", `docs/wiki/architecture/check-proof.md`의 "한계" |
| `cut-with-children/intent.md` | 46-49 | 용어: 묶음째 끊기 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나" |
| `cut-with-children/intent.md` | 50-54 | 결정의 자리, 그때 고칠 문서의 글 | 옮기지 않음: 위의 표와 진행 기록을 가리킬 뿐이고, 고칠 문서는 그때 고침 |
| `cut-with-children/intent.md` | 55-57 | 제한은 줄이기만 됨 | `docs/wiki/architecture/check-proof.md`의 "끊기" |
| `cut-with-children/intent.md` | 58-59 | 실행기 자신이 밖에서 끊기는 경우 | `docs/wiki/architecture/autonomous-sessions.md`의 "확인하지 않은 것과 남은 틈" |
| `cut-with-children/intent.md` | 60-62 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `cut-with-children/questions.md` | 1-6 | 제목, 배경 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나" |
| `cut-with-children/questions.md` | 7-11 | 질문 다섯의 선택지 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `cut-with-children/questions-2.md` | 1-6 | 제목, 배경 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기" |
| `cut-with-children/questions-2.md` | 7-8 | 남은 프로세스, 남은 경우의 선택지 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `cut-with-children/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `cut-with-children/cross-review.md` | 21-22 | 고치기 전에 멈추지 말고 실패, 초 숫자를 넣지 않음 | `docs/wiki/lessons/check-speed.md`의 "시험을 쓸 때" |
| `cut-with-children/cross-review.md` | 23-29 | 출력 기다림, 끊긴 claude, async, proof 파일, 정한 둘 | `docs/wiki/architecture/check-proof.md`의 "끊기", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", `docs/wiki/architecture/check-commands.md`, `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/intent.md` | 1-6 | 제목, 계기, 인터뷰 생략 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `deps-limit/intent.md` | 7-10 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기", `docs/wiki/architecture/autonomous-sessions.md`의 "의존성 설치". 기준은 `product/features/deps-limit/acceptance.json`에 남음 |
| `deps-limit/intent.md` | 11-25 | 결정표 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/intent.md` | 26-29 | 절 이름, 되돌리기 어려운 결정 없음 | 옮기지 않음: "없음"이라는 말뿐임 |
| `deps-limit/intent.md` | 30-32 | limited.mjs가 하는 일 | `docs/wiki/architecture/check-commands.md`의 앞 절 |
| `deps-limit/intent.md` | 33-34 | worktree-deps의 끊기와 알리는 줄, prove-check의 부르는 법 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `deps-limit/intent.md` | 35-38 | 실행기의 비동기 설치, 알리는 곳, 리더의 글 | `docs/wiki/architecture/autonomous-sessions.md`의 "의존성 설치" |
| `deps-limit/intent.md` | 39-40 | 세션 열기 8분과 handoff, 업데이트의 알림 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기", `docs/wiki/architecture/pmx-update.md` |
| `deps-limit/intent.md` | 41-42 | 고칠 문서의 목록 | 옮기지 않음: 그때 고칠 파일의 목록일 뿐임 |
| `deps-limit/intent.md` | 43-46 | 왜 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `deps-limit/intent.md` | 47-50 | 고정 검사 도중의 정지, 도는 검토자의 정지 | 옮기지 않음: 둘 다 고침(`docs/wiki/architecture/autonomous-parallel.md`, `docs/wiki/architecture/autonomous-sessions.md`) |
| `deps-limit/intent.md` | 51-52 | 되풀이되는 멈춤의 최악 시간, SIGKILL | `docs/wiki/architecture/autonomous-sessions.md`의 "한계", `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/intent.md` | 53-53 | 끊기지 않은 실패는 보고서에 적지 않음 | `docs/wiki/architecture/autonomous-sessions.md`의 "의존성 설치" |
| `deps-limit/intent.md` | 54-54 | 일부만 된 복사 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기". 그 뒤 고침 |
| `deps-limit/intent.md` | 55-56 | 끊는 코드 모으기, 실패한 설치가 남긴 것 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기", `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `deps-limit/intent.md` | 57-61 | 용어: 묶음째 끊기 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나" |
| `deps-limit/intent.md` | 62-65 | 결정의 자리 | 옮기지 않음: 위의 표와 진행 기록을 가리킬 뿐임 |
| `deps-limit/intent.md` | 66-69 | 실패한 설치의 남은 프로세스, 종료 코드 124 | `docs/wiki/architecture/check-commands.md`의 앞 절, `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `deps-limit/intent.md` | 70-73 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `deps-limit/questions.md` | 1-6 | 제목, 배경 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `deps-limit/questions.md` | 7-14 | 질문 여섯의 선택지 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/questions.md` | 15-18 | 두 번째 질문의 앞글 | 옮기지 않음: 앞의 질문이 정해졌다는 말뿐임 |
| `deps-limit/questions.md` | 19-19 | 동기로 기다리면 끝난 검토가 버려짐 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/questions.md` | 20-20 | 되풀이되는 멈춤 | `docs/wiki/architecture/autonomous-sessions.md`의 "한계", `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/questions.md` | 21-21 | 세션 열기의 30분 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/cross-review.md` | 1-21 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `deps-limit/cross-review.md` | 22-26 | 알리는 곳, 밖에서 끊기, 리더의 글, 잘리지 않게, 호출처 | `docs/wiki/architecture/autonomous-sessions.md`의 "의존성 설치", `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `deps-limit/cross-review.md` | 27-29 | 비동기, 되풀이, 세션 열기 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `deps-limit/cross-review.md` | 30-30 | 출력 한도 1MB에서 bash만 죽음 | 옮기지 않음: 고침. 값은 `scripts/lib/session.mjs`와 `scripts/lib/install/update.mjs`에 있음 |
| `deps-limit/cross-review.md` | 31-34 | 실패한 설치의 남은 프로세스, 숫자만 받기, judge의 제한 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `deps-limit/cross-review.md` | 35-41 | 표의 앞글 | 옮기지 않음: 표의 틀일 뿐임 |
| `deps-limit/cross-review.md` | 42-43 | node 모듈로 옮기기 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `prove-deps-limit/intent.md` | 1-6 | 제목, 계기, 인터뷰 생략 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `prove-deps-limit/intent.md` | 7-10 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/check-proof.md`의 "끊기". 기준은 `product/features/prove-deps-limit/acceptance.json`에 남음 |
| `prove-deps-limit/intent.md` | 11-16 | 끊는 방법, 설치마다 30분 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기", `docs/wiki/architecture/check-proof.md`의 "한계" |
| `prove-deps-limit/intent.md` | 17-17 | 신호로 죽은 설치 | `docs/wiki/architecture/check-proof.md`의 "끊기" |
| `prove-deps-limit/intent.md` | 18-18 | 0이 아닌 코드로 끝난 설치 | `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때". 그 뒤 견주게 됨 |
| `prove-deps-limit/intent.md` | 19-19 | 제한을 두는 곳 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기". 그 뒤 `scripts/worktree-deps` 안으로 옮김 |
| `prove-deps-limit/intent.md` | 20-23 | 절 이름, 되돌리기 어려운 결정 없음 | 옮기지 않음: "없음"이라는 말뿐임 |
| `prove-deps-limit/intent.md` | 24-30 | 설치를 띄우는 법, 까닭의 글, 신호 | `docs/wiki/architecture/check-proof.md`의 "끊기". 그때의 함수와 줄 수는 옮기지 않음: 코드에 있고 그 뒤 바뀜 |
| `prove-deps-limit/intent.md` | 31-34 | 왜 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `prove-deps-limit/intent.md` | 35-38 | 범위 밖: 실패한 설치의 판정, 다른 호출처 | 옮기지 않음: 둘 다 뒤에 고침(`docs/wiki/architecture/check-proof.md`) |
| `prove-deps-limit/intent.md` | 39-39 | 링크가 든 경로의 진입점 | `docs/wiki/lessons/check-speed.md`의 "고칠 때". 그 뒤 고침 |
| `prove-deps-limit/intent.md` | 40-41 | git 명령에는 제한 없음 | `docs/wiki/architecture/check-proof.md`의 "한계" |
| `prove-deps-limit/intent.md` | 42-45 | 용어: 묶음째 끊기 | `docs/wiki/architecture/check-commands.md`의 "어떻게 끊나" |
| `prove-deps-limit/intent.md` | 46-49 | 결정의 자리 | 옮기지 않음: 위의 표와 진행 기록을 가리킬 뿐임 |
| `prove-deps-limit/intent.md` | 50-52 | 설치에도 줄이기만 됨 | `docs/wiki/architecture/check-proof.md`의 "끊기" |
| `prove-deps-limit/intent.md` | 53-54 | 출력 한도 64MB | `docs/wiki/architecture/check-commands.md`의 "언제 끊나" |
| `prove-deps-limit/intent.md` | 55-57 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `prove-deps-limit/questions.md` | 1-6 | 제목, 배경 | `docs/wiki/architecture/check-proof.md` |
| `prove-deps-limit/questions.md` | 7-8 | 제한 시간과 실패한 설치의 선택지 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기", `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때" |
| `prove-deps-limit/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `prove-deps-limit/cross-review.md` | 21-24 | 신호로 죽은 설치, 남은 프로세스, 설치 출력 | `docs/wiki/architecture/check-proof.md`의 "끊기", `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때" |
| `prove-deps-limit/cross-review.md` | 25-26 | 범위 밖 목록, 왜의 표현 | 옮기지 않음: 그때 기획서의 글을 고친 기록일 뿐임 |
| `prove-deps-limit/cross-review.md` | 27-27 | 한 경우만 설치가 실패할 때 | `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때" |
| `prove-deps-limit/cross-review.md` | 28-28 | 전체 상한 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `prove-deps-limit/cross-review.md` | 29-35 | 제한을 worktree-deps 안에 두기 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `prove-install-failed/intent.md` | 1-6 | 제목, 계기, 인터뷰 생략 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `prove-install-failed/intent.md` | 7-10 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때". 기준은 `product/features/prove-install-failed/acceptance.json`에 남음 |
| `prove-install-failed/intent.md` | 11-20 | 결정표 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기", `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때" |
| `prove-install-failed/intent.md` | 21-24 | 절 이름, 되돌리기 어려운 결정 없음 | 옮기지 않음: "없음"이라는 말뿐임 |
| `prove-install-failed/intent.md` | 25-27 | worktree-deps가 내는 줄 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `prove-install-failed/intent.md` | 28-31 | 견주기, 120줄, 화면과 proof, pmx-correct | `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때" |
| `prove-install-failed/intent.md` | 32-35 | 왜 | `docs/wiki/architecture/check-proof.md`의 "검사 증명", `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `prove-install-failed/intent.md` | 36-41 | 거짓 증명이 나던 네 가지 길 | 옮기지 않음: 고침(`product/features/prove-install-failed/acceptance.json`). 막는 규칙은 `docs/wiki/architecture/check-proof.md`에 있음 |
| `prove-install-failed/intent.md` | 42-45 | 범위 밖: 똑같이 실패하는 폴더, 일부만 남은 것 | `docs/wiki/architecture/check-proof.md`의 "한계"(종류만) |
| `prove-install-failed/intent.md` | 46-46 | 0으로 끝났지만 온전하지 않은 설치 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기"(복사는 고침), `docs/wiki/architecture/check-proof.md`의 "한계" |
| `prove-install-failed/intent.md` | 47-48 | 한 번만 설치하기, 재시도 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `prove-install-failed/intent.md` | 49-53 | 용어: 경우 | `docs/wiki/architecture/check-proof.md`의 "검사 증명" |
| `prove-install-failed/intent.md` | 54-57 | 결정의 자리 | 옮기지 않음: 위의 표와 진행 기록을 가리킬 뿐임 |
| `prove-install-failed/intent.md` | 58-63 | lockfile을 바꾸는 패치, 우연한 실패, installFailed 칸 | `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때" |
| `prove-install-failed/intent.md` | 64-66 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `prove-install-failed/questions.md` | 1-6 | 제목, 배경 | `docs/wiki/architecture/check-proof.md`의 "검사 증명" |
| `prove-install-failed/questions.md` | 7-10 | 네 질문의 선택지 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `prove-install-failed/questions.md` | 11-11 | 일부만 된 복사 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기". 그 뒤 고침 |
| `prove-install-failed/cross-review.md` | 1-21 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `prove-install-failed/cross-review.md` | 22-22 | 집합을 견주는 규칙 | `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때", `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `prove-install-failed/cross-review.md` | 23-23 | 고치기 전에도 통과할 수 있는 단계 | 옮기지 않음: 그때 완료 기준의 글을 고친 기록일 뿐임 |
| `prove-install-failed/cross-review.md` | 24-29 | 이름 없는 실패, 줄바꿈, 남은 폴더, 까닭의 순서, 다시 돌리기, 빈 칸의 뜻 | `docs/wiki/architecture/check-proof.md`의 "설치가 실패했을 때" |
| `prove-install-failed/cross-review.md` | 30-31 | 복사 실패, node_modules 안의 복사 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `prove-install-failed/cross-review.md` | 32-32 | 다른 곳에 쓴 증명에 남는 npm 출력 | 옮기지 않음: 거절한 지적. 실행 출력과 같은 자리이고 사람이 고른 폴더임 |
| `prove-install-failed/cross-review.md` | 33-42 | 한 번 설치해 복사, 돌린 뒤 비교 | `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `half-copied-deps/intent.md` | 1-6 | 제목, 종류, 계기 | 옮기지 않음: 작업 번호와 앞 작업을 가리킬 뿐임 |
| `half-copied-deps/intent.md` | 7-15 | 무엇이 잘못됐나 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `half-copied-deps/intent.md` | 16-19 | 고침 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기" |
| `half-copied-deps/intent.md` | 20-24 | 범위 밖: npm ci가 남긴 것, 깨진 원본 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기", `docs/wiki/architecture/check-proof.md`의 "한계" |
| `half-copied-deps/intent.md` | 25-28 | 마지막 cp가 남긴 것도 지움 | `docs/wiki/architecture/check-proof.md`의 "의존성 넣기", `docs/wiki/decisions/check-speed.md`의 "증명, 설치, 끊기" |
| `half-copied-deps/intent.md` | 29-31 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `read-only-copy/intent.md` | 1-16 | 제목, 계기, 무엇이 잘못됐나 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `read-only-copy/intent.md` | 17-20 | 고침 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `read-only-copy/intent.md` | 21-24 | 범위 밖: 고정 검사가 남기는 읽기 전용 설정 | 옮기지 않음: 고침(`TASKS.md`의 T-113) |
| `read-only-copy/intent.md` | 25-28 | 실행기가 아니라 도우미를 고침 | `docs/wiki/lessons/check-speed.md`의 "고칠 때" |
| `read-only-copy/intent.md` | 29-31 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `red-copy-limit/intent.md` | 1-6 | 제목, 계기, 인터뷰 생략 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `red-copy-limit/intent.md` | 7-10 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기". 기준은 `product/features/red-copy-limit/acceptance.json`에 남음 |
| `red-copy-limit/intent.md` | 11-18 | 가져올 것, 낱개 파일, 비밀 파일의 이름 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기", `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본". 이름 하나하나는 `scripts/lib/verify/red.mjs`의 `HELD_BACK`에 있음 |
| `red-copy-limit/intent.md` | 19-21 | 복사 방법, 실패, 읽지 못하는 파일 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기", `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-copy-limit/intent.md` | 22-22 | 두고 온 파일이 있는 맞는 실패 | `docs/wiki/architecture/red-check.md`의 "다시 돌려 판정하기", `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-copy-limit/intent.md` | 23-23 | 링크 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기" |
| `red-copy-limit/intent.md` | 24-27 | 절 이름, 되돌리기 어려운 결정 없음 | 옮기지 않음: "없음"이라는 말뿐임 |
| `red-copy-limit/intent.md` | 28-34 | 파일마다 할 일 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기", `docs/wiki/architecture/red-check.md`의 "다시 돌려 판정하기" |
| `red-copy-limit/intent.md` | 35-38 | 왜 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `red-copy-limit/intent.md` | 39-45 | 범위 밖 | `docs/wiki/architecture/red-check.md`의 "한계", `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-copy-limit/intent.md` | 46-54 | 용어, 결정의 자리 | 옮기지 않음: "없음"이거나 위의 표와 진행 기록을 가리킬 뿐임 |
| `red-copy-limit/intent.md` | 55-57 | 모두 합쳐 10분 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기" |
| `red-copy-limit/intent.md` | 58-59 | 실패한 기준이 두 번 돎 | `docs/wiki/architecture/red-check.md`의 "다시 돌려 판정하기" |
| `red-copy-limit/intent.md` | 60-62 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `red-copy-limit/questions.md` | 1-6 | 제목, 배경 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/architecture/red-check.md`의 "다시 돌려 판정하기" |
| `red-copy-limit/questions.md` | 7-20 | 무엇을 가져오나, 비밀 폴더, 복사의 제한의 선택지 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-copy-limit/questions.md` | 21-25 | 두 번째 질문의 앞글 | 옮기지 않음: 앞의 질문이 정해졌다는 말뿐임 |
| `red-copy-limit/questions.md` | 26-30 | 두고 온 파일 때문에 난 실패 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본", `docs/wiki/architecture/red-check.md`의 "한계" |
| `red-copy-limit/questions.md` | 31-34 | 데이터 폴더의 평범한 이름 | `docs/wiki/architecture/red-check.md`의 "한계" |
| `red-copy-limit/cross-review.md` | 1-13 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `red-copy-limit/cross-review.md` | 14-26 | 외부 검토자의 글: 보장 범위, 링크, 실패의 구분, 제한 범위 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기", `docs/wiki/architecture/red-check.md`의 "한계" |
| `red-copy-limit/cross-review.md` | 27-30 | 빌드 출력 경로를 적게 하기, 임시 폴더에서 빌드 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-copy-limit/cross-review.md` | 31-38 | 패키지 이름의 순서 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기" |
| `red-copy-limit/cross-review.md` | 39-44 | 표의 앞글 | 옮기지 않음: 표의 틀일 뿐임 |
| `red-copy-limit/cross-review.md` | 45-48 | 보장 범위, 링크, 종료 코드 20, 목록 만들기 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기", `docs/wiki/architecture/red-check.md`의 "한계" |
| `red-copy-limit/cross-review.md` | 49-53 | 시험하는 법, 이름 목록, 경로를 넘기는 법 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기", `docs/wiki/lessons/check-speed.md`의 "시험을 쓸 때". 그때 단계의 초 숫자는 옮기지 않음: `product/features/red-copy-limit/acceptance.json`에 있음 |
| `red-copy-limit/cross-review.md` | 54-56 | 알리기, 데이터 폴더, 이름의 순서 | `docs/wiki/architecture/red-check.md`의 "다시 돌려 판정하기", `docs/wiki/architecture/red-check.md`의 "한계" |
| `red-copy-limit/cross-review.md` | 57-66 | 출력 경로 설정, 임시 폴더에서 빌드 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-nested-packages/intent.md` | 1-6 | 제목, 사람이 정한 방식 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-nested-packages/intent.md` | 7-10 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/red-check.md`의 앞 절. 기준은 `product/features/red-nested-packages/acceptance.json`에 남음 |
| `red-nested-packages/intent.md` | 11-17 | 이어 줄 폴더, 복사하는 프로젝트와 링크하는 프로젝트 | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기", `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-nested-packages/intent.md` | 18-18 | 프로젝트 안의 다른 패키지 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기" |
| `red-nested-packages/intent.md` | 19-21 | 다시 돌려 판정하기, Next.js의 거절 | `docs/wiki/architecture/red-check.md`의 "다시 돌려 판정하기" |
| `red-nested-packages/intent.md` | 22-22 | 패키지 없음의 문구 | `docs/wiki/architecture/red-check.md`의 "어디서 돌리나" |
| `red-nested-packages/intent.md` | 23-24 | 복사 실패, 다른 lockfile | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기", `docs/wiki/architecture/red-check.md`의 "한계", `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-nested-packages/intent.md` | 25-28 | 절 이름, 되돌리기 어려운 결정 없음 | 옮기지 않음: "없음"이라는 말뿐임 |
| `red-nested-packages/intent.md` | 29-32 | 이어 주는 차례와 법 | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기" |
| `red-nested-packages/intent.md` | 33-33 | 두고 오는 것, tsconfig, 볼 수 있는 사람 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기", `docs/wiki/architecture/red-check.md`의 "임시 폴더" |
| `red-nested-packages/intent.md` | 34-34 | 빠진 것이 있을 수 있는 경우 | `docs/wiki/architecture/red-check.md`의 "다시 돌려 판정하기". 모두 적은 것은 코드(`scripts/lib/verify/red.mjs`)에 있음 |
| `red-nested-packages/intent.md` | 35-35 | git에 있는 링크 | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기" |
| `red-nested-packages/intent.md` | 36-36 | 복사 실패의 까닭, 지우기 | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기", `docs/wiki/architecture/red-check.md`의 "임시 폴더" |
| `red-nested-packages/intent.md` | 37-39 | 도구 문제의 문구, 변경 기록 | `docs/wiki/architecture/red-check.md`의 "어디서 돌리나" |
| `red-nested-packages/intent.md` | 40-43 | 왜 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `red-nested-packages/intent.md` | 44-47 | 알아보지 못하는 문구, 삼킨 출력 | `docs/wiki/architecture/red-check.md`의 "한계"(종류만) |
| `red-nested-packages/intent.md` | 48-48 | worktree-deps와 따로 둠 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-nested-packages/intent.md` | 49-53 | 링크로 도는 프로젝트, 빌드 결과 없는 내부 패키지 | `docs/wiki/architecture/red-check.md`의 "한계"(종류만) |
| `red-nested-packages/intent.md` | 54-54 | 복사의 제한과 다른 비밀 파일 | `docs/wiki/architecture/red-check.md`의 "빌드 결과 가져오기". 그 뒤 고침 |
| `red-nested-packages/intent.md` | 55-56 | 패키지가 없는 폴더를 알리기 | 옮기지 않음: 하지 않은 다른 작업의 번호일 뿐임 |
| `red-nested-packages/intent.md` | 57-64 | 용어, 결정의 자리 | 옮기지 않음: "없음"이거나 위의 표와 진행 기록을 가리킬 뿐임 |
| `red-nested-packages/intent.md` | 65-69 | 제한 시간, 복사의 횟수와 크기, 두세 번 도는 기준 | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기", `docs/wiki/architecture/red-check.md`의 "한계", `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `red-nested-packages/intent.md` | 70-71 | 이름으로 알 수 없는 비밀 값 | `docs/wiki/architecture/red-check.md`의 "한계". 그 뒤 모양으로도 거름 |
| `red-nested-packages/intent.md` | 72-74 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `red-nested-packages/questions.md` | 1-6 | 제목, 배경 | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기" |
| `red-nested-packages/questions.md` | 7-11 | 잰 것 | `docs/wiki/lessons/check-speed.md`의 "잰 수", `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기" |
| `red-nested-packages/questions.md` | 12-16 | 다섯 질문의 선택지 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-nested-packages/cross-review.md` | 1-22 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `red-nested-packages/cross-review.md` | 23-23 | 테스트의 출력에 든 문구 | `docs/wiki/lessons/verify.md`의 "시험을 쓸 때" |
| `red-nested-packages/cross-review.md` | 24-25 | 넣은 뒤에 이어 주기, 링크인 node_modules | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기" |
| `red-nested-packages/cross-review.md` | 26-27 | 실제 next build, 복사 비용 | `docs/wiki/lessons/check-speed.md`의 "고칠 때", `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `red-nested-packages/cross-review.md` | 28-28 | worktree-deps와 같은 순서 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `red-nested-packages/cross-review.md` | 29-29 | 가짜 cp | 옮기지 않음: 그때 시험의 방법일 뿐임 |
| `red-nested-packages/cross-review.md` | 30-30 | git에 있는 링크 폴더 | `docs/wiki/architecture/red-check.md`의 "패키지 이어 주기" |
| `red-nested-packages/cross-review.md` | 31-32 | 문구로만 알아보기 | `docs/wiki/decisions/check-speed.md`의 "구현 전 확인의 복사본" |
| `codex-beside-gitleaks/intent.md` | 1-13 | 제목, 무엇이 잘못됐나 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `codex-beside-gitleaks/intent.md` | 14-17 | 고침 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/lessons/check-speed.md`의 "시험을 쓸 때" |
| `codex-beside-gitleaks/intent.md` | 18-21 | 겹친 작업 번호 | `docs/wiki/lessons/verify.md`의 "겪은 일" |
| `codex-beside-gitleaks/intent.md` | 22-24 | 겹친 번호를 막는 검사 | `docs/adr/0044` |
| `codex-beside-gitleaks/intent.md` | 25-25 | 시스템 폴더에 깔린 codex | 옮기지 않음: 테스트에 git과 bash가 필요해 뺄 수 없다는 그 테스트만의 사정임 |
| `suite-time-limit/intent.md` | 1-5 | 제목, 승인, 계기 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI", `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `suite-time-limit/intent.md` | 6-16 | 무엇이 잘못됐나, 잰 시간 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `suite-time-limit/intent.md` | 17-20 | 제한 40분 | `docs/wiki/architecture/check-commands.md`의 "언제 끊나", `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `suite-time-limit/intent.md` | 21-22 | CPU 시간으로 재기 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI", `docs/wiki/lessons/check-speed.md`의 "시험을 쓸 때" |
| `suite-time-limit/intent.md` | 23-25 | 멈춘 검사는 5분에 따로 끊김 | `docs/wiki/architecture/check-commands.md`의 "한계", `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `suite-time-limit/intent.md` | 26-26 | Stop hook의 20분 | `docs/wiki/architecture/stop-hook.md`의 "verify가 오래 걸리면" |
| `suite-time-limit/intent.md` | 27-28 | 다른 프로그램의 CPU | 옮기지 않음: 그 테스트만의 사정임. 재는 법은 `scripts/test/cpu-time.mjs`에 있음 |
| `suite-time-limit/intent.md` | 29-33 | 범위 밖 | 옮기지 않음: 하지 않은 일의 이름뿐이고, 남은 프로세스는 고침(`docs/wiki/architecture/autonomous-sessions.md`) |
| `suite-time-limit/intent.md` | 34-36 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `suite-time-limit/cross-review.md` | 1-21 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `suite-time-limit/cross-review.md` | 22-22 | Stop hook의 20분 | `docs/wiki/architecture/stop-hook.md` |
| `suite-time-limit/cross-review.md` | 23-27 | 문서, 시험의 값과 주석 | 옮기지 않음: 그때 고친 글과 시험의 기록일 뿐임. CPU 시간으로 재는 것은 `docs/wiki/lessons/check-speed.md`에 있음 |
| `suite-time-limit/cross-review.md` | 28-37 | 전체 테스트에만 40분, 검사 나누기 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `test-temp-cleanup/intent.md` | 1-5 | 제목, 승인, 계기 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `test-temp-cleanup/intent.md` | 6-14 | 무엇·누구, 하는 일 | `docs/wiki/architecture/check-commands.md`의 "임시 폴더". 기준은 `product/features/test-temp-cleanup/acceptance.json`에 남음 |
| `test-temp-cleanup/intent.md` | 15-19 | 이미 쌓인 폴더, 강제로 끊긴 테스트 | `docs/wiki/lessons/check-speed.md`의 "시험을 쓸 때" |
| `test-temp-cleanup/intent.md` | 20-24 | 모두 temp-dir.mjs를 씀 | `docs/wiki/architecture/check-commands.md`의 "임시 폴더", `docs/wiki/lessons/check-speed.md`의 "시험을 쓸 때" |
| `test-temp-cleanup/intent.md` | 25-28 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `long-test-files/intent.md` | 1-12 | 제목, 한 장 요약 | `docs/wiki/lessons/check-speed.md`의 "겪은 일". 기준은 `product/features/long-test-files/acceptance.json`에 남음 |
| `long-test-files/intent.md` | 13-23 | 무엇이 잘못됐나, 두 파일의 시간 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일". 그때 두 파일의 시간은 옮기지 않음: 고치기 전과 뒤의 시간이 남는 `product/features/long-test-files/progress.md`에 있음 |
| `long-test-files/intent.md` | 24-27 | 고침 | `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `long-test-files/intent.md` | 28-32 | 범위 밖 | 옮기지 않음: 하지 않은 일의 이름뿐이고, 제한은 뒤에 40분이 됨(`docs/wiki/architecture/check-commands.md`) |
| `long-test-files/intent.md` | 33-38 | 제한을 늘리지 않음, 파일을 나누지 않음, 한 프로세스 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI", `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `long-test-files/intent.md` | 39-41 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `ci-by-time/intent.md` | 1-8 | 제목, 무엇·누구, 성공 기준 | `docs/wiki/architecture/ci-checks.md`의 "나눠 돌리기". 기준은 `product/features/ci-by-time/acceptance.json`에 남음 |
| `ci-by-time/intent.md` | 9-14 | 나누는 법, 표 | `docs/wiki/architecture/ci-checks.md`의 "나눠 돌리기", `docs/adr/0057` |
| `ci-by-time/intent.md` | 15-15 | 표를 새로 고치는 법 | `docs/wiki/architecture/ci-checks.md`의 "나눠 돌리기" |
| `ci-by-time/intent.md` | 16-17 | 긴 파일을 둘이 나누기 | `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `ci-by-time/intent.md` | 18-19 | 다시 쓰는 조건, 믿는 조건 | `docs/wiki/architecture/ci-checks.md`의 "완료 기준이 결과를 다시 쓰기", `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건", `docs/adr/0057` |
| `ci-by-time/intent.md` | 20-20 | 나누라는 신호 | `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `ci-by-time/intent.md` | 21-25 | 기록, 되돌리기 어려운 결정 없음 | `docs/adr/0057` |
| `ci-by-time/intent.md` | 26-30 | 하는 일 | `docs/wiki/architecture/ci-checks.md`의 "나눠 돌리기", `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `ci-by-time/intent.md` | 31-33 | 왜 | `docs/adr/0057` |
| `ci-by-time/intent.md` | 34-38 | 범위 밖: 표를 스스로 고치기, 다른 긴 파일 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI", `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `ci-by-time/intent.md` | 39-47 | 용어, 결정의 자리 | 옮기지 않음: "없음"이거나 위의 표를 가리킬 뿐임 |
| `ci-by-time/intent.md` | 48-52 | 처음 표의 시간, 빨라진 정도는 뒤에 잼 | `docs/adr/0057`, `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `ci-by-time/intent.md` | 53-55 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `ci-by-time/cross-review.md` | 1-13 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `ci-by-time/cross-review.md` | 14-21 | 외부 검토자의 글: 두 번 도는 테스트, 망가진 표, 시간의 형식, 절반만 돌기 | `docs/wiki/architecture/ci-checks.md`의 "나눠 돌리기", `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `ci-by-time/cross-review.md` | 22-26 | 배분만 먼저 하기 | 옮기지 않음: 고르지 않은 방법. 잰 결과는 `docs/wiki/lessons/check-speed.md`의 "잰 수"에 있음 |
| `ci-by-time/cross-review.md` | 27-33 | 빨라진 정도의 기준, 인정하는 법 | `docs/wiki/lessons/check-speed.md`의 "잰 수", `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-by-time/cross-review.md` | 34-39 | 표의 앞글 | 옮기지 않음: 표의 틀일 뿐임 |
| `ci-by-time/cross-review.md` | 40-43 | 두 번 돌기, 망가진 표, 시간의 형식, 혼자 돌리기 | `docs/wiki/architecture/ci-checks.md`의 "나눠 돌리기", `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `ci-by-time/cross-review.md` | 44-44 | 빨라진 정도 | `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `ci-by-time/cross-review.md` | 45-49 | 인정하는 법, 빈 파일, MAKES, 둘째 파일, 신호 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건", `docs/wiki/architecture/ci-checks.md`의 "완료 기준이 결과를 다시 쓰기", `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일" |
| `ci-by-time/cross-review.md` | 50-51 | 고른지 보는 테스트, 이름을 모으지 않음 | 옮기지 않음: 그 시험의 값과 거절한 지적이고 `scripts/test/ci-in-parts.test.mjs`에 있음 |
| `ci-by-time/cross-review.md` | 52-52 | 머지 뒤 할 일 | `docs/adr/0057`, `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `ci-by-time/cross-review.md` | 53-61 | 배분만 먼저 하기 | 옮기지 않음: 고르지 않은 방법. 잰 결과는 `docs/wiki/lessons/check-speed.md`의 "잰 수"에 있음 |
| `ci-by-time/cross-review.md` | 62-83 | 두 번째 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `ci-by-time/cross-review.md` | 84-84 | 잰 단위 | `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `ci-by-time/cross-review.md` | 85-85 | 표를 바꿀 때의 함정 | `docs/wiki/architecture/ci-checks.md`의 "나눠 돌리기", `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `ci-by-time/cross-review.md` | 86-86 | 30초의 셈 | `docs/wiki/lessons/check-speed.md`의 "잰 수" |
| `ci-in-parts/intent.md` | 1-8 | 제목, 무엇·누구, 성공 기준 | `docs/wiki/architecture/ci-checks.md`. 기준은 `product/features/ci-in-parts/acceptance.json`에 남음 |
| `ci-in-parts/intent.md` | 9-13 | 4대로 나눔 | `docs/adr/0055`. 나누는 법은 바뀜(`docs/adr/0057`) |
| `ci-in-parts/intent.md` | 14-14 | 판정 작업이 하는 일 | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/intent.md` | 15-17 | 믿는 조건, 실패한 몫, 거짓 통과 막기 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건", `docs/adr/0055` |
| `ci-in-parts/intent.md` | 18-18 | PR마다 한 번 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI", `docs/wiki/architecture/ci-checks.md`의 "한계" |
| `ci-in-parts/intent.md` | 19-19 | GitHub Actions 안에서만 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/intent.md` | 20-21 | 앞 커밋의 CI, 연결한 프로젝트 | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/intent.md` | 22-25 | 절 이름, 되돌리기 어려운 결정 없음 | 옮기지 않음: "없음"이라는 말뿐임 |
| `ci-in-parts/intent.md` | 26-35 | 하는 일과 그림 | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/intent.md` | 36-38 | 왜 | `docs/wiki/lessons/check-speed.md`의 "잰 수", `docs/adr/0055` |
| `ci-in-parts/intent.md` | 39-40 | 두 번이 한 번이 됨 | `docs/wiki/architecture/ci-checks.md`의 "한계" |
| `ci-in-parts/intent.md` | 41-41 | 머지 뒤 main의 CI로 확인 | `docs/wiki/lessons/check-speed.md`의 "고칠 때" |
| `ci-in-parts/intent.md` | 42-43 | 검사의 수와 동시에 도는 한도 | `docs/wiki/architecture/ci-checks.md`의 "한계", `docs/adr/0055` |
| `ci-in-parts/intent.md` | 44-45 | 가장 긴 파일 쪼개기 | `docs/wiki/architecture/ci-checks.md`의 "긴 테스트 파일". 그 뒤 함 |
| `ci-in-parts/intent.md` | 46-46 | 연결한 프로젝트의 CI | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/intent.md` | 47-48 | 필수 검사가 비어 있음 | `docs/wiki/architecture/ci-checks.md`의 "작업", `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `ci-in-parts/intent.md` | 49-57 | 용어, 결정의 자리 | 옮기지 않음: "없음"이거나 위의 표를 가리킬 뿐임 |
| `ci-in-parts/intent.md` | 58-61 | 실패해도 시작, 나머지는 끝까지 | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/intent.md` | 62-62 | 결과를 못 받으면 직접 돌림 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/intent.md` | 63-64 | 덮어쓰기, 20분 | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/intent.md` | 65-66 | 새 기록 | `docs/adr/0055` |
| `ci-in-parts/intent.md` | 67-69 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `ci-in-parts/cross-review.md` | 1-15 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `ci-in-parts/cross-review.md` | 16-21 | 외부 검토자의 글: 실패의 순서, 끝까지 돌았는지, 결과를 만드는 파일 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/cross-review.md` | 22-25 | 두 번 돌리기를 지킬지 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI", `docs/wiki/architecture/ci-checks.md`의 "한계" |
| `ci-in-parts/cross-review.md` | 26-33 | 결과를 커밋에 묶기, 수집 장애 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/cross-review.md` | 34-39 | 표의 앞글 | 옮기지 않음: 표의 틀일 뿐임 |
| `ci-in-parts/cross-review.md` | 40-44 | 순서, 끝난 뒤 판정, 번호, 파일 목록, 내용으로 묶기 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/cross-review.md` | 45-46 | 워크플로끼리 멈춤, !cancelled() | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/cross-review.md` | 47-47 | GitHub Actions라는 표시 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/cross-review.md` | 48-48 | 이 PR에서는 확인되지 않음 | `docs/wiki/lessons/check-speed.md`의 "고칠 때" |
| `ci-in-parts/cross-review.md` | 49-49 | 동시에 도는 한도 | `docs/wiki/architecture/ci-checks.md`의 "한계", `docs/adr/0055` |
| `ci-in-parts/cross-review.md` | 50-50 | 못 받으면 직접 돌림 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/cross-review.md` | 51-51 | 필수 검사가 비어 있음 | `docs/wiki/architecture/ci-checks.md`의 "작업", `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `ci-in-parts/cross-review.md` | 52-60 | 두 작업이 각각 나눠 돌리기 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI", `docs/adr/0055` |
| `ci-in-parts/cross-review.md` | 61-75 | 두 번째 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `ci-in-parts/cross-review.md` | 76-77 | 몫의 번호를 확인하지 않음 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/cross-review.md` | 78-79 | 다른 폴더에서 돈 결과 | 옮기지 않음: 거절한 지적. 다르면 직접 돌릴 뿐이고 까닭이 보고에 나옴 |
| `ci-in-parts/cross-review.md` | 80-83 | 연결한 프로젝트의 CI 파일 | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-in-parts/cross-review.md` | 84-89 | 표의 앞글 | 옮기지 않음: 표의 틀일 뿐임 |
| `ci-in-parts/cross-review.md` | 90-90 | 번호 확인, 수를 못박지 않음 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건", `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `ci-in-parts/cross-review.md` | 91-91 | 다른 폴더에서 돈 결과 | 옮기지 않음: 거절한 지적. 다르면 직접 돌릴 뿐이고 까닭이 보고에 나옴 |
| `ci-in-parts/cross-review.md` | 92-94 | 20분, land, GitHub가 말하는 결과 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건" |
| `ci-in-parts/cross-review.md` | 95-96 | 표시를 지운 CI 파일을 견줌 | `docs/wiki/architecture/ci-checks.md`의 "작업". 견준 방법은 옮기지 않음: `scripts/test/ci-in-parts.test.mjs`에 있음 |
| `ci-in-parts/cross-review.md` | 97-104 | 몫의 수를 고정하기 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `ci-in-parts/cross-review.md` | 105-107 | 검토자의 글: 제한, 손으로 쓴 결과, 고쳐 쓴 결과 | `docs/wiki/architecture/ci-checks.md`의 "결과를 믿는 조건". 셋 다 고침 |
| `ci-judges/intent.md` | 1-5 | 제목, 승인 | `docs/wiki/decisions/check-speed.md`의 "시간과 CI" |
| `ci-judges/intent.md` | 6-13 | 무엇: 관련 테스트만, 다시 보기, 두 검사 | `docs/wiki/architecture/ci-checks.md`의 "작업", `docs/wiki/architecture/landing.md`의 "`--ci`: CI가 판정하는 프로젝트", `docs/adr/0015` |
| `ci-judges/intent.md` | 14-16 | 왜 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/adr/0015` |
| `ci-judges/intent.md` | 17-20 | 지키는 것 | `docs/wiki/architecture/landing.md`의 "`--ci`: CI가 판정하는 프로젝트", `docs/adr/0015` |
| `ci-judges/intent.md` | 21-24 | 범위 밖: 워크플로와 package.json의 명령 | `docs/wiki/architecture/ci-checks.md`의 "한계", `docs/adr/0015` |
| `ci-judges/intent.md` | 25-28 | CI가 판정하는 프로젝트란 | `docs/wiki/architecture/landing.md`의 "`--ci`: CI가 판정하는 프로젝트" |
| `ci-judges/intent.md` | 29-31 | 필수 검사가 아님, 작업을 따로 둠 | `docs/wiki/architecture/ci-checks.md`의 "작업", `docs/adr/0015` |
| `ci-judges/intent.md` | 32-34 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `ci-speed/intent.md` | 1-9 | 제목, 계기, 성공 기준 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/lessons/check-speed.md`의 "잰 수", `docs/adr/0019`. 기준은 `product/features/ci-speed/acceptance.json`에 남음 |
| `ci-speed/intent.md` | 10-14 | 결정의 자리 | `docs/adr/0019` |
| `ci-speed/intent.md` | 15-17 | 직접 돌린 테스트의 임시 폴더 | `docs/wiki/architecture/check-commands.md`의 "임시 폴더". 그 뒤 고침 |
| `ci-speed/intent.md` | 18-19 | 연결한 프로젝트의 CI | `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-speed/intent.md` | 20-25 | test:scripts에만, projects.yml | `docs/wiki/architecture/ci-checks.md`의 "완료 기준이 결과를 다시 쓰기", `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `ci-speed/intent.md` | 26-29 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `land-finished-message/intent.md` | 1-12 | 제목, 무엇이 잘못됐나 | `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
| `land-finished-message/intent.md` | 13-18 | 고침 | `docs/wiki/architecture/landing.md`의 "커밋 메시지", `docs/wiki/decisions/check-speed.md`의 "land의 메시지" |
| `land-finished-message/intent.md` | 19-22 | 이미 커밋한 TASKS.md | `docs/wiki/architecture/landing.md`의 "한계" |
| `land-finished-message/intent.md` | 23-26 | 새로 적은 Planned 줄은 쓰지 않음 | `docs/wiki/decisions/check-speed.md`의 "land의 메시지" |
| `land-finished-message/intent.md` | 27-29 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `land-in-progress-message/intent.md` | 1-10 | 제목, 무엇이 잘못됐나 | `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/architecture/landing.md`의 "커밋 메시지" |
| `land-in-progress-message/intent.md` | 11-14 | 고침 | `docs/wiki/architecture/landing.md`의 "커밋 메시지" |
| `land-in-progress-message/intent.md` | 15-18 | 진행 중인 작업이 둘 이상 | `docs/wiki/architecture/landing.md`의 "한계" |
| `land-in-progress-message/intent.md` | 19-22 | 다른 줄로 채우지 않음 | `docs/wiki/architecture/landing.md`의 "커밋 메시지", `docs/wiki/decisions/check-speed.md`의 "land의 메시지" |
| `land-in-progress-message/intent.md` | 23-25 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `revert-in-ci/intent.md` | 1-6 | 제목, 계기, 사람의 말 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그" |
| `revert-in-ci/intent.md` | 7-14 | 무엇·누구, 성공 기준 | `docs/wiki/lessons/check-speed.md`의 "겪은 일". 기준은 `product/features/revert-in-ci/acceptance.json`에 남음 |
| `revert-in-ci/intent.md` | 15-22 | CI에서 예외 끄기, 까닭 문장, 로컬 | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/intent.md` | 23-24 | 보고서의 되돌리기 줄 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "되돌리기" |
| `revert-in-ci/intent.md` | 25-27 | CI에서 통과하던 것 | 옮기지 않음: 고침(`product/features/revert-in-ci/acceptance.json`). 까닭 문장을 찾을 때 폴더를 보지 않는 것은 `docs/wiki/architecture/test-counting.md`에 있음 |
| `revert-in-ci/intent.md` | 28-28 | 완료 기준의 되돌리기 | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/intent.md` | 29-30 | 덮어쓸 수 있는 변수 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그", `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/intent.md` | 31-34 | 사람의 승인으로 통과, 지워지는 완료 기준 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그", `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/intent.md` | 35-35 | 검사를 바꾸는 PR | `docs/adr/0015`, `docs/wiki/architecture/ci-checks.md`의 "작업" |
| `revert-in-ci/intent.md` | 36-36 | 로컬 예외를 없애기 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그"(T-084) |
| `revert-in-ci/intent.md` | 37-38 | 머지된 뒤 main의 CI | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/intent.md` | 39-42 | 용어 | 옮기지 않음: "없음"이라는 말뿐임 |
| `revert-in-ci/intent.md` | 43-52 | 결정표 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그" |
| `revert-in-ci/intent.md` | 53-56 | CI=false도 CI | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/intent.md` | 57-59 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라는 말뿐임 |
| `revert-in-ci/questions.md` | 1-4 | 제목, 배경 | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/questions.md` | 5-8 | 확인한 것: 완료 기준의 되돌리기, 보호 설정 | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외", `docs/wiki/architecture/autonomous-merge-gate.md`의 "되돌리기". 통과하던 꼴은 옮기지 않음: 고침 |
| `revert-in-ci/questions.md` | 9-11 | 머지 관문, 변수 | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외", `docs/wiki/architecture/autonomous-merge-gate.md`의 "되돌리기", `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그" |
| `revert-in-ci/questions.md` | 12-21 | CI를 아는 법, 보일 문장, 로컬의 선택지 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그" |
| `revert-in-ci/questions.md` | 22-24 | 보고서의 줄 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "되돌리기" |
| `revert-in-ci/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `revert-in-ci/cross-review.md` | 21-22 | 까닭 문장이 안 나옴, 반대로 시키는 지시 | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외", `docs/wiki/lessons/check-speed.md`의 "시험을 쓸 때" |
| `revert-in-ci/cross-review.md` | 23-25 | 완료 기준의 되돌리기, 변수가 함께일 때, CI=false | `docs/wiki/architecture/test-counting.md`의 "정확한 되돌리기의 예외" |
| `revert-in-ci/cross-review.md` | 26-26 | 보호 설정의 이름 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "되돌리기" |
| `revert-in-ci/cross-review.md` | 27-28 | 로컬 예외 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그" |
| `running-ci-logs/cross-review.md` | 1-13 | 자리와 안내 글 | 옮기지 않음: 그 검토의 날짜, 자리와 사람 수의 기록일 뿐임 |
| `running-ci-logs/cross-review.md` | 14-23 | 외부 검토자의 글: 오류 줄이 없는 로그, 첫 명령의 출력, 시험 | 옮기지 않음: 셋 다 거절한 지적. 지금 하는 일은 `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차"에 있음 |
| `running-ci-logs/cross-review.md` | 24-29 | 표의 앞글 | 옮기지 않음: 표의 틀일 뿐임 |
| `running-ci-logs/cross-review.md` | 30-31 | 첫 명령의 출력, 오류 줄이 없는 로그 | 오류 줄이 없는 로그는 `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차". 첫 명령의 출력은 옮기지 않음: 실제 CI에서 확인하고 거절한 지적 |
| `running-ci-logs/cross-review.md` | 32-32 | 끝난 뒤의 로그도 뒷정리 글로 끝남 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/lessons/check-speed.md`의 "겪은 일", `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그" |
| `running-ci-logs/cross-review.md` | 33-34 | 맞지 않는 문구, 없는 시험 | 옮기지 않음: 그때 고친 글과 거절한 지적일 뿐임 |
| `running-ci-logs/cross-review.md` | 35-43 | 단계의 시각으로 고르기 | `docs/wiki/decisions/check-speed.md`의 "되돌리기 예외와 CI 로그" |
| `running-ci-logs/cross-review.md` | 44-46 | 검토자의 글 | `docs/wiki/architecture/autonomous-merge-gate.md`의 "CI와 빠른 절차", `docs/wiki/lessons/check-speed.md`의 "겪은 일" |
