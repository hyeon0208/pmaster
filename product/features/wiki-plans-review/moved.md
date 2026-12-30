# 옮긴 기록(wiki-plans-review)

원본(`product/features/`의 30개 파일, 커밋 62378134)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 코드를 보고 썼다. 원본과 다르면 코드가 맞다. 다른 것: 크기로 1~5명이던 기본값, 리뷰가 읽는 곳(작업 폴더에서 git tree로), 정지해도 돌던 검토자, 내용이 보이지 않던 되살린 지적, 버려지던 최종 점검의 답, 가짜로만 확인했던 Codex의 답.
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)만 적힌 것은 이미 거기에 있어 다시 쓰지 않았다. 있던 위키 페이지가 적힌 것도 대부분 이미 거기 있었다.
- `review-unify-fixes`에는 기획서가 없었다. 남는 `progress.md`에서 배운 것만 `docs/wiki/lessons/review.md`에 옮겼다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `review-unify/intent.md` | 1-11 | 제목, 승인, 변경 이력 | `docs/wiki/decisions/review.md`의 "단계, 인원, 자리" |
| `review-unify/intent.md` | 12-22 | 한 장 요약 | `docs/wiki/architecture/review.md`. 크기로 1~5명인 기본값은 `docs/adr/0022`가 바꿈 |
| `review-unify/intent.md` | 23-32 | 두 시점, 직접 부르기 | `docs/wiki/architecture/review.md`의 "두 단계" |
| `review-unify/intent.md` | 33-42 | 검토자 모으기 | `docs/wiki/architecture/review.md`의 "누가 무엇을 보나" |
| `review-unify/intent.md` | 43-65 | 관점과 페르소나 | `docs/wiki/architecture/review.md`의 "누가 무엇을 보나". 규칙·구조와 보안을 큰 변경에만 두던 "언제" 칸은 옮기지 않음: 같은 문서의 68줄이 모든 관점을 늘 본다고 바꿈 |
| `review-unify/intent.md` | 66-76 | 인원과 크기 표 | `docs/wiki/architecture/review.md`의 "몇 명이 보나", `docs/wiki/policy/autonomous-merge.md`의 "검토자 수". 1명이 아닌 기본값은 `docs/adr/0022`가 바꿈 |
| `review-unify/intent.md` | 77-81 | 크기를 밝히기, 한 번의 입력, 기본값, 안전장치 파일, 자율 작업 | `docs/wiki/architecture/review.md`의 "몇 명이 보나", `docs/wiki/decisions/review.md`의 "바뀐 결정" |
| `review-unify/intent.md` | 82-89 | 기획 단계의 질문 | `docs/wiki/architecture/review.md`의 "나온 의견을 처리하는 법" |
| `review-unify/intent.md` | 90-96 | 리더 결정, 기록 | `docs/wiki/architecture/review.md`의 "나온 의견을 처리하는 법"와 "기록" |
| `review-unify/intent.md` | 97-102 | 왜 | `docs/wiki/lessons/review.md`의 "겪은 일", `docs/wiki/decisions/review.md`의 "단계, 인원, 자리" |
| `review-unify/intent.md` | 103-107 | 범위 밖 | 옮기지 않음: 자율 작업은 뒤에 같은 방식을 쓰게 됨(`docs/adr/0002`). 문서만 보는 명령을 두지 않은 것은 `docs/wiki/decisions/review.md`의 "단계, 인원, 자리" |
| `review-unify/intent.md` | 108-118 | 성공 기준 | `docs/wiki/architecture/review.md`. 기준은 `product/features/review-unify/acceptance.json`에 남음 |
| `review-unify/intent.md` | 119-124 | AI가 정한 크기 구분, 겹쳐 맡지 않기 | `docs/wiki/architecture/review.md`의 "몇 명이 보나"와 "누가 무엇을 보나" |
| `review-unify/intent.md` | 125-131 | 기록 파일 이름 | `docs/adr/0001` |
| `review-unify/intent.md` | 132-138 | 디자인, 개발 스택 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `review-unify-rest/intent.md` | 1-5 | 무엇·누구, 성공 기준 | `docs/wiki/lessons/review.md`의 "겪은 일". 기준은 `product/features/review-unify-rest/acceptance.json`에 남음 |
| `review-unify-rest/intent.md` | 6-13 | 결정표 | `docs/wiki/decisions/review.md`의 "단계, 인원, 자리". 막지 못하는 것은 `docs/wiki/architecture/autonomous-review.md`의 "한계" |
| `review-unify-rest/intent.md` | 14-17 | 리더의 기획 리뷰, 범위 없는 실행 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나", `docs/wiki/architecture/review.md`의 "몇 명이 보나" |
| `review-unify-rest/intent.md` | 18-18 | 완료 기준 초안을 먼저 | `docs/wiki/architecture/review.md`의 "나온 의견을 처리하는 법" |
| `review-unify-rest/intent.md` | 19-20 | 범위를 잇는 테스트, 순서를 보는 테스트 | 옮기지 않음: 테스트가 있음(`scripts/test/review-unify-rest.test.mjs`) |
| `review-unify-rest/intent.md` | 21-22 | 크기 계산, 운영 관점 | `docs/wiki/architecture/review.md`의 "몇 명이 보나"와 "누가 무엇을 보나" |
| `review-unify-rest/intent.md` | 23-24 | 시작 화면과 오류 글 | `docs/wiki/architecture/review.md`의 "몇 명이 보나"(오류가 출처와 이유를 말함). 시작 화면의 글은 옮기지 않음: 코드에 있음(`scripts/lib/auto/text.mjs`) |
| `review-unify-rest/intent.md` | 25-27 | 왜 | `docs/wiki/lessons/review.md`의 "겪은 일" |
| `review-unify-rest/intent.md` | 28-32 | 범위 밖 | 옮기지 않음: 그때 하지 않은 작은 일의 목록. 실행기가 기획 리뷰를 직접 돌리지 않는 것은 `docs/wiki/decisions/review.md`의 "단계, 인원, 자리" |
| `review-unify-rest/intent.md` | 33-38 | 승인 범위라는 말, 의견을 물은 기록 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나" |
| `review-unify-rest/intent.md` | 39-43 | 승인 범위를 읽는 곳, 멈추는 글 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나", `docs/wiki/architecture/review.md`의 "몇 명이 보나" |
| `review-unify-rest/intent.md` | 44-46 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `subscription-reviewers/intent.md` | 1-7 | 제목, 승인, 요청 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/intent.md` | 8-31 | 한 장 요약, 결정표 | `docs/wiki/architecture/subscribed-codex.md`, `docs/wiki/decisions/review.md`의 "구독 중인 Codex", `docs/adr/0021`. 검토의 지적 수는 옮기지 않음: 그 검토의 기록일 뿐임 |
| `subscription-reviewers/intent.md` | 32-34 | 묻기 | `docs/wiki/architecture/subscribed-codex.md`의 "묻기" |
| `subscription-reviewers/intent.md` | 35-35 | 저장 | `docs/wiki/architecture/subscribed-codex.md`의 "저장" |
| `subscription-reviewers/intent.md` | 36-37 | 쓰기, 바꾸기 | `docs/wiki/architecture/subscribed-codex.md`의 "자리와 부르기"와 "묻기" |
| `subscription-reviewers/intent.md` | 38-38 | 자율 작업 | `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/intent.md` | 39-40 | 읽기 제한 | `docs/wiki/architecture/subscribed-codex.md`의 "읽을 수 있는 곳", `docs/adr/0021` |
| `subscription-reviewers/intent.md` | 41-53 | 질문 글 | `docs/wiki/architecture/subscribed-codex.md`의 "보내는 것과 학습"(내용). 글 그대로는 옮기지 않음: 코드에 있고 테스트가 고정함(`scripts/lib/review/subscription.mjs`) |
| `subscription-reviewers/intent.md` | 54-58 | 왜 | `docs/wiki/architecture/subscribed-codex.md`의 첫머리, `docs/adr/0021`의 "맥락"과 "선택지" |
| `subscription-reviewers/intent.md` | 59-70 | 학습과 요금(OpenAI 문서), 확인하지 못한 것 | `docs/wiki/architecture/subscribed-codex.md`의 "보내는 것과 학습"과 "한계와 확인하지 않은 것" |
| `subscription-reviewers/intent.md` | 71-74 | 코드가 나감, 읽을 수 있는 곳, 실제로 본 것 | `docs/adr/0021`의 "읽기 제한에서 본 것", `docs/wiki/architecture/subscribed-codex.md`의 "읽을 수 있는 곳" |
| `subscription-reviewers/intent.md` | 75-76 | 제한 시간, 한도 | `docs/wiki/architecture/review.md`의 "누가 무엇을 보나", `docs/wiki/architecture/subscribed-codex.md`의 "한계와 확인하지 않은 것", `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/intent.md` | 77-80 | 막지 못하는 길, 키체인, `/pmx-auto`만 쓰는 사람 | `docs/adr/0021`의 "결과", `docs/wiki/architecture/subscribed-codex.md`의 "한계와 확인하지 않은 것" |
| `subscription-reviewers/intent.md` | 81-96 | 구현 때 바꿀 보호 파일 | 옮기지 않음: 그 작업에만 쓴 승인 목록 |
| `subscription-reviewers/intent.md` | 97-103 | 범위 밖 | `docs/wiki/architecture/subscribed-codex.md`의 "자리와 부르기", `docs/wiki/decisions/review.md`의 "구독 중인 Codex". Codex에서 돌리기는 그 뒤에 함(`docs/adr/0067`) |
| `subscription-reviewers/intent.md` | 104-107 | 용어 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `subscription-reviewers/intent.md` | 108-111 | 저장하는 값, 비용, 로그인 출력을 옮기지 않기 | `docs/wiki/architecture/subscribed-codex.md`의 "저장"과 "묻기" |
| `subscription-reviewers/intent.md` | 112-124 | 어떤 AI가 검토하나 | `docs/adr/0021`, `docs/adr/0067`, `docs/wiki/architecture/subscribed-codex.md`의 첫머리. 사람의 말 원문은 옮기지 않음: 뜻은 결정에 있음 |
| `subscription-reviewers/intent.md` | 125-139 | 질문 글에 더한 한 줄 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex", `docs/adr/0021`의 "결과". 사람의 말 원문은 옮기지 않음: 뜻은 결정에 있음 |
| `subscription-reviewers/intent.md` | 140-146 | 구현 때 실제 Codex를 돌려도 되나 | 옮기지 않음: 그 구현에만 쓴 허락 |
| `subscription-reviewers/intent.md` | 147-155 | 승인할 때 정한 나머지 여섯 가지 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/intent.md` | 156-165 | AI가 혼자 정한 것 | `docs/wiki/architecture/subscribed-codex.md`의 "묻기", "저장", "자리와 부르기", `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/intent.md` | 166-168 | 코드를 OpenAI로 보냄 | `docs/adr/0021` |
| `subscription-reviewers/cross-review.md` | 1-20 | 기획 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `subscription-reviewers/cross-review.md` | 21-25 | 읽기 제한, 환경 변수, 직접 치는 `codex exec` | `docs/wiki/architecture/subscribed-codex.md`의 "읽을 수 있는 곳"과 "저장", `docs/adr/0021`의 "결과" |
| `subscription-reviewers/cross-review.md` | 26-27 | 저장할 수 없는 창, 저장하지 못한 것을 알리기 | `docs/wiki/architecture/subscribed-codex.md`의 "묻기"와 "저장" |
| `subscription-reviewers/cross-review.md` | 28-28 | 보호 파일 목록 | 옮기지 않음: 표에 들어 있음(`scripts/lib/protected-paths.mjs`) |
| `subscription-reviewers/cross-review.md` | 29-34 | 제한 시간, 남는 본체, 이유 남기기, 로그인 출력, 키체인, 새 파일 | `docs/wiki/architecture/subscribed-codex.md`, `docs/wiki/architecture/review.md`의 "누가 무엇을 보나", `docs/wiki/lessons/review.md`의 "겪은 일" |
| `subscription-reviewers/cross-review.md` | 35-35 | 자율 작업의 diff 거르기 | `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 36-38 | 선택지 설명, 자리 규칙, 바른 입력의 대조 | `docs/wiki/architecture/subscribed-codex.md`의 "저장"과 "자리와 부르기", `docs/wiki/lessons/review.md`의 "시험을 쓸 때" |
| `subscription-reviewers/cross-review.md` | 39-40 | 기획서의 문구 고치기 | 옮기지 않음: 그 기획서의 글만 고친 지적 |
| `subscription-reviewers/cross-review.md` | 41-42 | 바꾸는 법, 값이 없는 옛 승인 | `docs/wiki/architecture/subscribed-codex.md`의 "묻기"와 "한계와 확인하지 않은 것", `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 43-48 | 사람에게 물은 것 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 49-58 | 백지 대안 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 59-79 | 코드 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `subscription-reviewers/cross-review.md` | 80-82 | 로그아웃 뒤에도 끄기 | `docs/wiki/architecture/subscribed-codex.md`의 "묻기" |
| `subscription-reviewers/cross-review.md` | 83-83 | 질문 글에 빠진 것 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex", `docs/wiki/lessons/review.md`의 "검토 코드를 고칠 때" |
| `subscription-reviewers/cross-review.md` | 84-84 | 실제 `codex exec`를 돌리지 않음 | `docs/wiki/architecture/subscribed-codex.md`의 "한계와 확인하지 않은 것"(지금은 실제로 답함) |
| `subscription-reviewers/cross-review.md` | 85-86 | 리더의 실패도 함께 봄, 뒤 작업의 이유 | `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 87-87 | `/pmx-auto`만 쓰는 사람 | `docs/wiki/architecture/subscribed-codex.md`의 "한계와 확인하지 않은 것" |
| `subscription-reviewers/cross-review.md` | 88-88 | 빠진 이유가 영어로 나옴 | 옮기지 않음: 다른 모델의 이유와 오류 글도 영어라 받지 않은 지적 |
| `subscription-reviewers/cross-review.md` | 89-92 | 답을 정하는 함수, 깨진 파일, 판 번호 고정, 규칙 표 | `docs/wiki/architecture/subscribed-codex.md`의 "저장", `docs/wiki/lessons/review.md`의 "겪은 일"과 "검토 코드를 고칠 때", `docs/adr/0021`의 "결과" |
| `subscription-reviewers/cross-review.md` | 93-93 | 맡은 일이 많은 파일 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" 아래 "아직 나누지 않은 것" |
| `subscription-reviewers/cross-review.md` | 94-96 | guard가 막는 것, 모르는 실행 | `docs/wiki/architecture/subscribed-codex.md`의 "저장", `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex". 자세한 꼴은 옮기지 않음: 고침(`scripts/lib/guard.mjs`) |
| `subscription-reviewers/cross-review.md` | 97-98 | 뺀 파일의 이름, 시작 화면에 알리기 | `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 99-99 | 실행 권한이 없는 `codex` | 옮기지 않음: 이미 고침(`scripts/lib/review/subscription.mjs`의 `runCli`) |
| `subscription-reviewers/cross-review.md` | 100-100 | guard가 읽지 못하는 묶은 명령 | `docs/adr/0021`의 "결과"(전부터 적혀 있음) |
| `subscription-reviewers/cross-review.md` | 101-101 | 읽기만 하는 도구는 지나감 | `docs/wiki/lessons/review.md`의 "검토 코드를 고칠 때" |
| `subscription-reviewers/cross-review.md` | 102-102 | 지워도 통과하는 안전 동작 | `docs/wiki/lessons/review.md`의 "시험을 쓸 때" |
| `subscription-reviewers/cross-review.md` | 103-103 | 첫 검토를 아는 법 | `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 104-104 | 도구 실행기 예외가 만든 구멍 | `docs/wiki/lessons/review.md`의 "검토 코드를 고칠 때". 자세한 꼴은 옮기지 않음: 고침(`scripts/lib/guard.mjs`) |
| `subscription-reviewers/cross-review.md` | 105-105 | `.env`는 열지 않기 | `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 106-106 | 실패 표시를 쓰지 못할 때 | 옮기지 않음: 이미 고침(`scripts/lib/review/main.mjs`의 `unkept`) |
| `subscription-reviewers/cross-review.md` | 107-108 | 실제 이유 적기, 두 흐름이 같은 함수로 알림 | `docs/wiki/architecture/autonomous-review.md`의 "구독 중인 Codex" |
| `subscription-reviewers/cross-review.md` | 109-109 | 짧은 제한 시간의 테스트 | `docs/wiki/lessons/review.md`의 "시험을 쓸 때" |
| `subscription-reviewers/cross-review.md` | 110-110 | 테스트를 더한 곳 | 옮기지 않음: 테스트가 있음(`scripts/test/subscription-reviewers.test.mjs`) |
| `subscription-reviewers/cross-review.md` | 111-111 | 스킬의 설명과 경로도 감 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex", `docs/adr/0021`의 "결과" |
| `subscription-reviewers/cross-review.md` | 112-112 | 모양이 틀린 설정 파일 | 옮기지 않음: 손으로 고쳐야만 생기고 Codex가 켜지지 않아 받지 않은 지적 |
| `subscription-reviewers/cross-review.md` | 113-123 | 백지 대안 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex"와 그 아래 "아직 나누지 않은 것", `docs/wiki/architecture/subscribed-codex.md`의 "저장" |
| `codex-answer-form/intent.md` | 1-6 | 제목, 승인 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `codex-answer-form/intent.md` | 7-23 | 결정표 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `codex-answer-form/intent.md` | 24-31 | 형식 만들기, 넘기기, `null`, 실패한 까닭 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/architecture/subscribed-codex.md`의 "자리와 부르기" |
| `codex-answer-form/intent.md` | 32-35 | 왜 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `codex-answer-form/intent.md` | 36-41 | 범위 밖 | `docs/wiki/architecture/autonomous-review.md`의 "확인하지 않은 것과 남은 틈", `docs/wiki/decisions/review.md`의 "구독 중인 Codex". 다른 외부 모델의 형식 옵션은 옮기지 않음: 모델마다 달라 하지 않은 일 |
| `codex-answer-form/intent.md` | 42-49 | 용어, 고칠 문서 | 옮기지 않음: 용어는 "없음"이고, 나머지는 그 작업에서 고칠 문서의 목록임 |
| `codex-answer-form/intent.md` | 50-52 | `crossReview`의 Codex에도 같이 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건"(실행기의 검토 자리이면 넘김) |
| `codex-answer-form/intent.md` | 53-55 | 지시문에도 형식 적기, 확인 전에 켜기, 견줄 기록 없음 | `docs/wiki/architecture/autonomous-review.md`의 "확인하지 않은 것과 남은 틈", `docs/wiki/decisions/review.md`의 "구독 중인 Codex". 지시문에 형식을 함께 적는 것은 옮기지 않음: 코드에 있음(`scripts/lib/auto/review.mjs`) |
| `codex-answer-form/intent.md` | 56-59 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `codex-answer-form/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `codex-answer-form/cross-review.md` | 21-24 | 까닭에 섞이는 코드, 200자 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `codex-answer-form/cross-review.md` | 25-25 | 다른 모델은 그대로인지 보는 기준 | 옮기지 않음: 기준에 들어 있음(`product/features/codex-answer-form/acceptance.json`) |
| `codex-answer-form/cross-review.md` | 26-26 | 실패 문구가 모든 부름에서 바뀜 | `docs/wiki/architecture/subscribed-codex.md`의 "자리와 부르기" |
| `codex-answer-form/cross-review.md` | 27-27 | 망가진 답에서 `null` 빼기 | 옮기지 않음: 기준에 들어 있음(`product/features/codex-answer-form/acceptance.json`) |
| `codex-answer-form/cross-review.md` | 28-28 | T-111에 볼 것 | 옮기지 않음: `TASKS.md`에 할 일을 적으라는 지적일 뿐임 |
| `codex-answer-form/cross-review.md` | 29-30 | 확인 전에 켜기 | `docs/wiki/decisions/review.md`의 "구독 중인 Codex" |
| `security-seat/intent.md` | 1-6 | 제목, 승인 | `docs/wiki/decisions/review.md`의 "단계, 인원, 자리" |
| `security-seat/intent.md` | 7-23 | 한 장 요약, 결정표 | `docs/adr/0047`, `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나" |
| `security-seat/intent.md` | 24-34 | 자리 표 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나"의 표. 바꾸기 전의 배정은 `docs/adr/0047`의 "맥락" |
| `security-seat/intent.md` | 35-40 | 순서, 바깥 모델, 커밋마다 기억하기, 기록의 이유 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나", `docs/adr/0047`, `docs/wiki/architecture/review.md`의 "기록" |
| `security-seat/intent.md` | 41-44 | 왜 | `docs/adr/0047`의 "맥락", `docs/wiki/lessons/review.md`의 "겪은 일" |
| `security-seat/intent.md` | 45-49 | 범위 밖, 위험하지 않게 된 작업 | `docs/adr/0022`, `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나"(인원은 줄지 않음) |
| `security-seat/intent.md` | 50-52 | 관문이 관점을 세는 대안, 최종 점검의 자리 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기", `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나" |
| `security-seat/intent.md` | 53-60 | 용어, 고칠 문서 | 옮기지 않음: 용어는 "없음"이고, 나머지는 그 작업에서 고칠 문서의 목록임 |
| `security-seat/intent.md` | 61-67 | AI가 혼자 정한 것 | `docs/adr/0047`의 "결정", `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나"와 "한계", `docs/wiki/architecture/review.md`의 "누가 무엇을 보나"(남은 모델의 기록) |
| `security-seat/intent.md` | 68-70 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `security-seat/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `security-seat/cross-review.md` | 21-26 | 예외, 한 커밋이면 같음, 커밋별로 남기기, 두 흐름 | `docs/adr/0047`, `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나" |
| `security-seat/cross-review.md` | 27-27 | 스킬의 설명 고치기 | 옮기지 않음: 이미 고침(`.claude/skills/pmx-review/SKILL.md`) |
| `security-seat/cross-review.md` | 28-28 | 최소 테스트 수 | 옮기지 않음: 기준에 들어 있음(`product/features/security-seat/acceptance.json`) |
| `security-seat/cross-review.md` | 29-31 | 두 대안 | `docs/adr/0047`의 "선택지" |
| `one-reviewer-default/intent.md` | 1-5 | 제목, 계기 | `docs/adr/0022`의 "맥락" |
| `one-reviewer-default/intent.md` | 6-17 | 한 장 요약, 결정표 | `docs/adr/0022`의 "결정" |
| `one-reviewer-default/intent.md` | 18-20 | 수를 정하는 곳 | `docs/wiki/architecture/review.md`의 "몇 명이 보나" |
| `one-reviewer-default/intent.md` | 21-31 | 위험한 작업의 파일, `risky:` 줄, git이 말하지 못할 때 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나", `docs/wiki/policy/autonomous-merge.md`의 "검토자 수". 파일마다의 목록은 옮기지 않음: 코드에 있음(`scripts/lib/review/lineup.mjs`의 `riskyPath`) |
| `one-reviewer-default/intent.md` | 32-34 | 같은 함수, 기획 리뷰 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나", `docs/wiki/architecture/review.md`의 "몇 명이 보나" |
| `one-reviewer-default/intent.md` | 35-36 | `default`로 남기기 | `docs/wiki/architecture/review.md`의 "몇 명이 보나", `docs/adr/0022`의 "결정" |
| `one-reviewer-default/intent.md` | 37-40 | 왜, 잰 수 | `docs/adr/0022`의 "이유", `docs/wiki/lessons/review.md`의 "잰 수" |
| `one-reviewer-default/intent.md` | 41-47 | 범위 밖 | `docs/adr/0022`, `docs/wiki/policy/autonomous-merge.md`의 "검토자 수". 보안 자리는 그 뒤에 함(`docs/adr/0047`). 설치와 업데이트 코드에 `risky:` 줄을 쓰는 것은 `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나" |
| `one-reviewer-default/intent.md` | 48-55 | 용어, 결정 기록의 자리 | `docs/adr/0022` |
| `one-reviewer-default/intent.md` | 56-61 | AI가 정한 목록, 두 낱말 목록 | `docs/wiki/decisions/review.md`의 "단계, 인원, 자리", `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나" |
| `one-reviewer-default/intent.md` | 62-63 | 바깥 모델이 덜 불림 | `docs/wiki/architecture/subscribed-codex.md`의 "자리와 부르기" |
| `one-reviewer-default/intent.md` | 64-67 | 되돌리는 법 | `docs/adr/0022`의 "이유" |
| `one-reviewer-default/cross-review.md` | 1-18 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `one-reviewer-default/cross-review.md` | 19-22 | 늘 3명이 됨, 숫자로 적으면 1명 | `docs/adr/0022`, `docs/wiki/architecture/review.md`의 "몇 명이 보나" |
| `one-reviewer-default/cross-review.md` | 23-26 | git 실패, 위험 목록, 줄의 범위, 리더에게 알리기 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나" |
| `one-reviewer-default/cross-review.md` | 27-27 | 목록이 갈라질 위험 | `docs/wiki/architecture/autonomous-review.md`의 "몇 명이 무엇을 보나"(테스트가 파일마다 적게 함), `docs/wiki/decisions/review.md`의 "단계, 인원, 자리" |
| `one-reviewer-default/cross-review.md` | 28-29 | 낱말의 예, 모호한 기준 | 옮기지 않음: 기준과 테스트에 있음(`product/features/one-reviewer-default/acceptance.json`) |
| `one-reviewer-default/cross-review.md` | 30-31 | 기획은 늘 1명이라는 대안 | `docs/wiki/decisions/review.md`의 "단계, 인원, 자리" |
| `one-answer-rule/intent.md` | 1-7 | 제목, 승인 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `one-answer-rule/intent.md` | 8-23 | 결정표 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `one-answer-rule/intent.md` | 24-38 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일". 실행기가 적은 값을 덮던 것은 `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건"(지금 규칙) |
| `one-answer-rule/intent.md` | 39-45 | 규칙 하나, 까닭을 남기는 법 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `one-answer-rule/intent.md` | 46-50 | 형식이 틀린 답의 치명적 지적 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `one-answer-rule/intent.md` | 51-53 | 지시문에 알리기, 자리로 세기 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `one-answer-rule/intent.md` | 54-62 | 범위 밖 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `one-answer-rule/intent.md` | 63-70 | 용어, 고칠 문서 | 옮기지 않음: 용어는 "없음"이고, 나머지는 그 작업에서 고칠 문서의 목록임 |
| `one-answer-rule/intent.md` | 71-77 | AI가 혼자 정한 것 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기", `docs/wiki/architecture/autonomous-review.md`의 "확인하지 않은 것과 남은 틈" |
| `one-answer-rule/intent.md` | 78-80 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `one-answer-rule/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `one-answer-rule/cross-review.md` | 21-24 | 치명적 지적과 "아직 열림" 남기기 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `one-answer-rule/cross-review.md` | 25-29 | 공개 글, 외부 자리의 번호, 최종 점검, 이유의 값 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `one-answer-rule/cross-review.md` | 30-31 | 선택 칸의 `null` | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건"(뒤에 Codex에만 허용) |
| `review-answer-kept/intent.md` | 1-6 | 제목, 계기 | `docs/wiki/lessons/review.md`의 "겪은 일" |
| `review-answer-kept/intent.md` | 7-13 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일" |
| `review-answer-kept/intent.md` | 14-27 | 원인, 모르는 것 | `docs/wiki/lessons/review.md`의 "겪은 일"와 "잰 수", `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `review-answer-kept/intent.md` | 28-35 | 고침 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `review-answer-kept/intent.md` | 36-41 | 검토 없이 머지되는 길 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건"(인정하는 조건과 그 까닭) |
| `review-answer-kept/intent.md` | 42-47 | 범위 밖 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건". 나머지 둘은 그 뒤에 고침(`product/features/blocked-reviewer/acceptance.json`, `product/features/one-answer-rule/acceptance.json`) |
| `review-answer-kept/intent.md` | 48-52 | 45분, 60분 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `review-answer-kept/intent.md` | 53-55 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `review-answer-kept/cross-review.md` | 1-9 | 자리 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `review-answer-kept/cross-review.md` | 10-10 | 실행되지 못한 Codex | 옮기지 않음: 원인을 찾는 일이 남아 있어 `TASKS.md`의 T-111이 가리킴 |
| `review-answer-kept/cross-review.md` | 11-20 | 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `review-answer-kept/cross-review.md` | 21-22 | 최종 점검도 0건으로 보임 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/lessons/review.md`의 "겪은 일" |
| `review-answer-kept/cross-review.md` | 23-23 | 정지 테스트 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기"(그 뒤에 검토자도 끊음) |
| `review-answer-kept/cross-review.md` | 24-25 | 최종 점검의 지시, 45분을 계산하는 테스트 | 옮기지 않음: 이미 고침(`scripts/lib/auto/review.mjs`, `scripts/test/review-answer-kept.test.mjs`) |
| `review-answer-kept/cross-review.md` | 26-28 | 답이 없는 이유 나누기, 사용 한도 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `review-answer-kept/cross-review.md` | 29-37 | 규칙을 하나로 모으는 대안 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `blocked-reviewer/intent.md` | 1-11 | 한 장 요약 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `blocked-reviewer/intent.md` | 12-14 | 무엇 | `docs/wiki/lessons/review.md`의 "겪은 일", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `blocked-reviewer/intent.md` | 15-19 | 왜, 잰 수, 막힌 호출의 모양 | `docs/wiki/lessons/review.md`의 "겪은 일"와 "잰 수", `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `blocked-reviewer/intent.md` | 20-25 | 범위 밖 | `docs/wiki/architecture/autonomous-review.md`의 "한계", `docs/wiki/architecture/autonomous-sessions.md`(커밋의 guard도 함께 도는 구조), `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `blocked-reviewer/intent.md` | 26-28 | 용어 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `blocked-reviewer/intent.md` | 29-41 | 결정 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기"(남기는 글) |
| `blocked-reviewer/intent.md` | 42-45 | 이어 간 세션 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `blocked-reviewer/intent.md` | 46-48 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `blocked-reviewer/cross-review.md` | 1-13 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `blocked-reviewer/cross-review.md` | 14-38 | Codex의 의견 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기"(받은 것). 의견의 원문은 옮기지 않음: 아래 결정 표에 답이 있음 |
| `blocked-reviewer/cross-review.md` | 39-42 | 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `blocked-reviewer/cross-review.md` | 43-49 | 까닭을 모를 때, 세는 도구, `Exit code`, 이어 간 세션, `date` | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `blocked-reviewer/cross-review.md` | 50-50 | guard를 느슨하게 할 유인 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `blocked-reviewer/cross-review.md` | 51-52 | 기준의 단계 고치기 | 옮기지 않음: 기준에 들어 있음(`product/features/blocked-reviewer/acceptance.json`) |
| `blocked-reviewer/cross-review.md` | 53-54 | 규칙의 예외와 순서, 바로 보류하지 않기 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `blocked-reviewer/cross-review.md` | 55-63 | 도구를 부르지 않은 답 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기", `docs/wiki/lessons/review.md`의 "잰 수" |
| `local-review-real/intent.md` | 1-7 | 제목 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/intent.md` | 8-18 | 비밀 값 검사의 결정 | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰", `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/intent.md` | 19-19 | 리뷰가 읽는 곳 | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰"(만들면서 다른 방법으로 바꿈), `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/intent.md` | 20-25 | 다 싣지 못한 파일, 커밋과 작업 폴더 | `docs/wiki/architecture/autonomous-review.md`의 "사람이 돌리는 리뷰가 알리는 이름", `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/intent.md` | 26-33 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일"(종류만) |
| `local-review-real/intent.md` | 34-41 | 고침 | `docs/wiki/architecture/autonomous-judging.md`, `docs/wiki/architecture/autonomous-review.md`의 "사람이 돌리는 리뷰가 알리는 이름" |
| `local-review-real/intent.md` | 42-48 | 범위 밖 | `docs/wiki/architecture/autonomous-judging.md`의 "한계와 확인하지 않은 것". 기준을 찾지 못한 `verify`는 그 뒤에 고침(`docs/wiki/architecture/comparison-base.md`) |
| `local-review-real/intent.md` | 49-56 | 용어, 고칠 문서 | 옮기지 않음: 용어는 "없음"이고, 나머지는 그 작업에서 고칠 문서의 목록임 |
| `local-review-real/intent.md` | 57-62 | AI가 혼자 정한 것 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰", `docs/wiki/architecture/autonomous-judging.md` |
| `local-review-real/intent.md` | 63-65 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `local-review-real/questions.md` | 1-4 | 질문의 배경 | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰" |
| `local-review-real/questions.md` | 5-8 | 비밀 값 검사는 어디서 읽나 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/questions.md` | 9-14 | 리뷰는 어디서 읽나 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰"(처음에 고른 것을 바꿈) |
| `local-review-real/questions.md` | 15-18 | 다 싣지 못한 파일 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/questions.md` | 19-23 | 작업 폴더가 마지막 커밋과 다를 때 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/questions-2.md` | 1-4 | 질문의 배경 | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰" |
| `local-review-real/questions-2.md` | 5-10 | 비밀 값 검사가 보지 않는 파일 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰", `docs/wiki/architecture/autonomous-judging.md`의 "한계와 확인하지 않은 것" |
| `local-review-real/questions-2.md` | 11-15 | 커밋하지 않은 규칙 파일 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/cross-review.md` | 1-13 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `local-review-real/cross-review.md` | 14-32 | Codex의 의견 | `docs/wiki/architecture/autonomous-judging.md`, `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰"(받은 것). 의견의 원문은 옮기지 않음: 아래 결정 표에 답이 있음 |
| `local-review-real/cross-review.md` | 33-36 | 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `local-review-real/cross-review.md` | 37-40 | 모순된 말, 커밋과 작업 폴더가 다른 경우 | `docs/wiki/architecture/autonomous-review.md`의 "사람이 돌리는 리뷰가 알리는 이름" |
| `local-review-real/cross-review.md` | 41-47 | 빠진 객체, 로그인, 받는 쪽, 규칙 파일, 임시 폴더 | `docs/wiki/architecture/autonomous-judging.md`의 "사람이 돌리는 비밀 값 검사와 리뷰", `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `local-review-real/cross-review.md` | 48-56 | 객체를 직접 넘기는 대안 | `docs/wiki/decisions/review.md`의 "사람이 돌리는 검사와 리뷰" |
| `one-line-dispute/intent.md` | 1-5 | 제목 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `one-line-dispute/intent.md` | 6-12 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일", `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `one-line-dispute/intent.md` | 13-16 | 고침 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `one-line-dispute/intent.md` | 17-22 | 범위 밖 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기"(검토자가 쓴 지적은 그대로 둠). 나머지는 바꾸지 않은 것의 목록 |
| `one-line-dispute/intent.md` | 23-27 | 거절하지 않고 바꾸기 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `one-line-dispute/intent.md` | 28-30 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `closed-stays-closed/intent.md` | 1-7 | 제목, 승인 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `closed-stays-closed/intent.md` | 8-22 | 결정표 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `closed-stays-closed/intent.md` | 23-27 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일", `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `closed-stays-closed/intent.md` | 28-32 | 고침 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `closed-stays-closed/intent.md` | 33-39 | 범위 밖 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기", `docs/wiki/architecture/autonomous-review.md`의 "한계" |
| `closed-stays-closed/intent.md` | 40-47 | 용어, WEAKER로 적기 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `closed-stays-closed/intent.md` | 48-52 | AI가 혼자 정한 것 | `docs/wiki/architecture/autonomous-review.md`의 "한계", `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `closed-stays-closed/intent.md` | 53-55 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `closed-stays-closed/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `closed-stays-closed/cross-review.md` | 21-23 | WEAKER로 적기 | `docs/wiki/decisions/review.md`의 "답을 세고 지적을 닫기" |
| `closed-stays-closed/cross-review.md` | 24-27 | 같은 커밋, 주석, 목록을 만드는 함수 하나 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `keep-findings/intent.md` | 1-6 | 제목, 승인 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `keep-findings/intent.md` | 7-21 | 한 장 요약, 결정표 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다", `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `keep-findings/intent.md` | 22-32 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일" |
| `keep-findings/intent.md` | 33-40 | 고침 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `keep-findings/intent.md` | 41-50 | 버린 방법 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기", `docs/wiki/lessons/review.md`의 "잰 수" |
| `keep-findings/intent.md` | 51-53 | 위험 하나 | 옮기지 않음: 남은 빈틈의 꼴은 적지 않음 |
| `keep-findings/intent.md` | 54-56 | 늦어질 수 있음, 디스크가 가득 참 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `keep-findings/intent.md` | 57-59 | 되살린 지적의 내용이 보이지 않음 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답"(그 뒤에 고침) |
| `keep-findings/intent.md` | 60-60 | 정전은 시험하지 못함 | `docs/wiki/architecture/autonomous-resume.md`의 "한계", `docs/wiki/lessons/review.md`의 "시험을 쓸 때" |
| `keep-findings/intent.md` | 61-62 | "아직 열림"과 치명적이지 않은 지적은 되살리지 않음 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `keep-findings/intent.md` | 63-63 | 최종 점검의 먼저 온 답 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다"(그 뒤에 이어받게 됨) |
| `keep-findings/intent.md` | 64-64 | 새로 시작하면 이어지지 않음 | `docs/wiki/architecture/autonomous-resume.md`의 "한계" |
| `keep-findings/intent.md` | 65-66 | 고침 전에 시작한 실행 | `docs/wiki/lessons/review.md`의 "검토 코드를 고칠 때" |
| `keep-findings/intent.md` | 67-71 | 범위 밖, 다음 작업 | `docs/wiki/architecture/autonomous-resume.md`의 "확인하지 않은 것"(봉인 횟수와 기다리는 시간, T-095: 하지 않고 할 일에서 뺌). 나머지는 그 뒤에 함(`product/features/stop-cuts-reviewers/acceptance.json`, `product/features/restored-finding-text/acceptance.json`, `product/features/closed-stays-closed/acceptance.json`) |
| `keep-findings/intent.md` | 72-76 | 바꾼 파일, 기준과 시험을 함께 커밋 | `docs/wiki/lessons/review.md`의 "시험을 쓸 때". 파일 목록은 옮기지 않음: 그 작업에만 쓴 승인 목록 |
| `keep-findings/intent.md` | 77-82 | 구현에서 달라진 점 | `docs/wiki/lessons/review.md`의 "시험을 쓸 때" |
| `keep-findings/intent.md` | 83-88 | 사람이 정한 것 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `keep-findings/intent.md` | 89-94 | 겹치는 작업과 순서 | 옮기지 않음: 그때의 작업 순서일 뿐이고 모두 끝남(`TASKS.md`) |
| `keep-findings/intent.md` | 95-100 | AI가 혼자 정한 것 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기". 진행 화면에 보여 주지 않는 것은 옮기지 않음: 요청에 없던 일 |
| `keep-findings/intent.md` | 101-103 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `keep-findings/cross-review.md` | 1-19 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `keep-findings/cross-review.md` | 20-22 | 디스크까지 내려쓰기 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다" |
| `keep-findings/cross-review.md` | 23-25 | 기준의 단계 고치기 | 옮기지 않음: 기준에 들어 있음(`product/features/keep-findings/acceptance.json`) |
| `keep-findings/cross-review.md` | 26-27 | 되살리지 않는 답, 옛 실행 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다", `docs/wiki/lessons/review.md`의 "검토 코드를 고칠 때" |
| `keep-findings/cross-review.md` | 28-28 | 작업 줄의 파일 | 옮기지 않음: 그 작업의 줄만 고친 지적 |
| `keep-findings/cross-review.md` | 29-32 | 내용 보이기, 최종 점검, 답마다 봉인 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기", `docs/wiki/architecture/autonomous-resume.md` |
| `keep-findings/cross-review.md` | 33-41 | 백지 대안 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `keep-findings/cross-review.md` | 42-59 | 코드 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `keep-findings/cross-review.md` | 60-63 | 한 커밋에 넣기, 반쪽 파일 | `docs/wiki/lessons/review.md`의 "잰 수"와 "시험을 쓸 때", `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `keep-findings/cross-review.md` | 64-67 | 못 읽은 파일 알리기, 쓰지 못할 때, 내려쓰기의 시험, 후속 작업 | `docs/wiki/architecture/autonomous-resume.md`의 "봉인한 상태로만 이어 간다", `docs/wiki/lessons/review.md`의 "시험을 쓸 때". 못 읽은 파일을 로그에 남기는 것은 옮기지 않음: 쓰는 순간에 꺼졌을 때만 생겨 받지 않은 지적 |
| `keep-findings/cross-review.md` | 68-74 | 백지 대안 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기". `writeJson`을 고치는 안은 옮기지 않음: 모든 저장이 느려지는지 재지 않아 받지 않은 의견 |
| `restored-finding-text/intent.md` | 1-7 | 제목 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `restored-finding-text/intent.md` | 8-24 | 결정표 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답", `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `restored-finding-text/intent.md` | 25-28 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일" |
| `restored-finding-text/intent.md` | 29-37 | 고침 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답", `docs/wiki/architecture/autonomous-merge-gate.md`(공개 이슈에 요약을 싣지 않는 때) |
| `restored-finding-text/intent.md` | 38-46 | 범위 밖 | `docs/wiki/architecture/autonomous-resume.md`의 "한계". 머지된 작업의 요약은 그 뒤에 일부만 고침(`docs/wiki/policy/autonomous-merge.md`의 "바뀐 기록") |
| `restored-finding-text/intent.md` | 47-54 | 용어, 고칠 문서 | 옮기지 않음: 용어는 "없음"이고, 나머지는 그 작업에서 고칠 문서의 목록임 |
| `restored-finding-text/intent.md` | 55-59 | 제목과 파일만 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답", `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `restored-finding-text/intent.md` | 60-62 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
| `restored-finding-text/questions.md` | 1-6 | 질문의 배경 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답", `docs/wiki/lessons/review.md`의 "겪은 일" |
| `restored-finding-text/questions.md` | 7-10 | 어떤 지적을 보여 주나 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `restored-finding-text/questions.md` | 11-14 | 관점을 모를 때 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `restored-finding-text/questions.md` | 15-18 | 보안이 아닌 지적의 공개 글 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `restored-finding-text/questions.md` | 19-21 | 리더에게 주는 때와 꼴 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기", `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `restored-finding-text/questions-review.md` | 1-8 | 머지된 작업의 요약 | `docs/wiki/architecture/autonomous-merge-gate.md`(그 뒤에 일부만 고침, T-123: 고쳤다고 알 수 없는 보안 지적이 남은 채 머지된 작업만 요약을 싣지 않음) |
| `restored-finding-text/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원, 안내 글. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `restored-finding-text/cross-review.md` | 21-25 | 기준에 두 칸 넣기, 테스트 나누기, 기다리는 작업의 글 | 옮기지 않음: 기준과 테스트에 있음(`product/features/restored-finding-text/acceptance.json`) |
| `restored-finding-text/cross-review.md` | 26-27 | 4,000자, 아는 관점 | `docs/wiki/architecture/autonomous-review.md`의 "지적과 답" |
| `restored-finding-text/cross-review.md` | 28-29 | 머지된 작업의 요약 | `docs/wiki/policy/autonomous-merge.md`의 "바뀐 기록"(그 뒤에 일부만 고침, T-123) |
| `stop-cuts-reviewers/intent.md` | 1-5 | 제목 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `stop-cuts-reviewers/intent.md` | 6-9 | 무엇이 잘못됐나 | `docs/wiki/lessons/review.md`의 "겪은 일" |
| `stop-cuts-reviewers/intent.md` | 10-13 | 고침 | `docs/wiki/architecture/autonomous-sessions.md`의 "권한과 끊기", `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건". 5초마다 보는 것은 `docs/wiki/architecture/autonomous-runner.md`의 상태 파일 표 |
| `stop-cuts-reviewers/intent.md` | 14-20 | 끊긴 검토를 세는 법 | `docs/wiki/architecture/autonomous-review.md`의 "답을 세는 조건" |
| `stop-cuts-reviewers/intent.md` | 21-29 | 버린 방법 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `stop-cuts-reviewers/intent.md` | 30-34 | 바깥 모델, 고침 전에 시작한 실행 | `docs/wiki/architecture/autonomous-review.md`의 "한계", `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기", `docs/wiki/lessons/review.md`의 "검토 코드를 고칠 때" |
| `stop-cuts-reviewers/intent.md` | 35-40 | AI가 혼자 정한 것 | `docs/wiki/decisions/review.md`의 "지적을 잃지 않기와 멈추기" |
| `stop-cuts-reviewers/intent.md` | 41-43 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이거나 코드만 되돌리면 된다는 말뿐임 |
