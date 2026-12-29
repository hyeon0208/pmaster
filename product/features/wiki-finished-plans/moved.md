# 옮긴 기록(wiki-finished-plans)

원본(`product/features/`의 27개 파일, 커밋 976190bd)의 줄마다 옮긴 문서나 옮기지 않은 이유다. 테스트(`scripts/test/wiki-finished-plans.test.mjs`)가 읽는다.

- 지금 동작은 원본이 아니라 `scripts/lib/guard.mjs`를 보고 썼다. 원본과 다르면 코드가 맞다.
- "의" 뒤는 그 쪽의 절 이름이다. 결정 기록(`docs/adr/`)만 적힌 것은 이미 거기에 있어 다시 쓰지 않았다.

| 원본 | 줄 | 내용 | 옮긴 곳 |
|---|---|---|---|
| `guard-behind-tools/intent.md` | 1-5 | 제목과 종류 | 옮기지 않음: 제목, 작업 종류, 인터뷰를 생략한 이유. 작업 줄은 `TASKS.md`에 있음 |
| `guard-behind-tools/intent.md` | 6-9 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guard-commands.md`의 "다른 명령을 실행하는 도구" |
| `guard-behind-tools/intent.md` | 10-18 | 결정표 | `docs/wiki/architecture/guard-commands.md`, `docs/wiki/decisions/guard.md` |
| `guard-behind-tools/intent.md` | 19-22 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `guard-behind-tools/intent.md` | 23-33 | 무엇이 잘못됐나 | `docs/wiki/lessons/guard.md`(잰 수). 표의 꼴은 옮기지 않음: 모두 고쳤고 `scripts/test/guard.test.mjs`의 `guard-behind-*` 시험이 지킴 |
| `guard-behind-tools/intent.md` | 34-41 | 고침 1~5 | `docs/wiki/architecture/guard-commands.md`의 "다른 명령을 실행하는 도구"와 "시간" |
| `guard-behind-tools/intent.md` | 42-44 | 첫째 읽기가 벗기는 이름 | `docs/wiki/architecture/guard-commands.md`의 "세 번 읽기" |
| `guard-behind-tools/intent.md` | 45-53 | 버린 방법 | `docs/wiki/decisions/guard.md` |
| `guard-behind-tools/intent.md` | 54-61 | 잘못 막을 위험, 잰 수 | `docs/wiki/lessons/guard.md`, `docs/adr/0043` |
| `guard-behind-tools/intent.md` | 62-70 | 그때의 범위 | `docs/wiki/architecture/guard-commands.md`의 "읽지 못하는 것". 뒤에 읽게 된 도구는 옮기지 않음: 이미 고침(`docs/adr/0046`, `docs/adr/0062`) |
| `guard-behind-tools/intent.md` | 71-74 | ADR을 새로 쓰기로 함 | 옮기지 않음: 했음(`docs/adr/0043`) |
| `guard-behind-tools/intent.md` | 75-80 | AI가 혼자 정한 것 | `docs/wiki/decisions/guard.md` |
| `guard-behind-tools/intent.md` | 81-83 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `guard-behind-tools/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/guard-commands.md`의 첫 문단 |
| `guard-behind-tools/questions.md` | 5-8 | Q1 모르는 이름 | `docs/wiki/architecture/guard-commands.md`의 "다른 명령을 실행하는 도구", `docs/wiki/decisions/guard.md` |
| `guard-behind-tools/questions.md` | 9-12 | Q2 도구의 범위 | `docs/wiki/decisions/guard.md`, 남는 `product/features/guard-behind-tools/progress.md`. 고르지 않은 도구는 뒤에 읽게 됨(`docs/adr/0046`, `docs/adr/0062`) |
| `guard-behind-tools/questions.md` | 13-17 | Q3 깊거나 많은 명령 | `docs/wiki/architecture/guard-commands.md`의 "시간". 시작 폴더와 명령의 수를 곱한 한도는 옮기지 않음: 쓰지 않음(엄한 폴더 하나로 판정) |
| `guard-behind-tools/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `guard-behind-tools/cross-review.md` | 21-25 | `repeat … do`, `find`의 시작 폴더, `sh -c` | `docs/wiki/architecture/guard-commands.md`의 "다른 명령을 실행하는 도구"와 "읽지 못하는 것" |
| `guard-behind-tools/cross-review.md` | 26-26 | 풀린 것 0개를 확인하는 항목 | `docs/wiki/lessons/guard.md` |
| `guard-behind-tools/cross-review.md` | 27-27 | `once`가 건너뛸 수 있음 | `docs/wiki/architecture/guard-commands.md`의 "시간" |
| `guard-behind-tools/cross-review.md` | 28-28 | 2초 제한 | 옮기지 않음: 시험의 방식을 그대로 두기로 함, `scripts/test/guard.test.mjs`에 있음 |
| `guard-behind-tools/cross-review.md` | 29-30 | `find -exec rm`, `npm exec` | `docs/wiki/decisions/guard.md` |
| `guard-behind-tools/cross-review.md` | 31-32 | T-121 | `docs/wiki/decisions/guard.md`의 "아직 정하지 않은 것" |
| `guard-comment-quotes/intent.md` | 1-5 | 제목과 종류 | 옮기지 않음: 제목, 작업 종류, 인터뷰를 생략한 이유. 작업 줄은 `TASKS.md`에 있음 |
| `guard-comment-quotes/intent.md` | 6-9 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guard-commands.md`의 "세 번 읽기"와 "묶음과 주석" |
| `guard-comment-quotes/intent.md` | 10-17 | 결정표 | `docs/wiki/architecture/guard-commands.md`, `docs/wiki/decisions/guard.md` |
| `guard-comment-quotes/intent.md` | 18-21 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `guard-comment-quotes/intent.md` | 22-36 | 무엇이 잘못됐나 | `docs/wiki/lessons/guard.md`(원인과 잰 수). 표의 꼴은 옮기지 않음: 모두 고쳤고 `scripts/test/guard.test.mjs`가 지킴 |
| `guard-comment-quotes/intent.md` | 37-45 | 고침 | `docs/wiki/architecture/guard-commands.md`의 "세 번 읽기"와 "묶음과 주석" |
| `guard-comment-quotes/intent.md` | 46-54 | 버린 방법 | `docs/wiki/decisions/guard.md` |
| `guard-comment-quotes/intent.md` | 55-63 | 잘못 막을 위험, 잰 수 | `docs/wiki/lessons/guard.md`, `docs/adr/0042` |
| `guard-comment-quotes/intent.md` | 64-71 | 그때의 범위 | `docs/wiki/architecture/guard-commands.md`의 "읽지 못하는 것". 도구(T-118)는 옮기지 않음: 이미 고침 |
| `guard-comment-quotes/intent.md` | 72-77 | ADR에 적을 것 | `docs/wiki/decisions/guard.md`(둘째 읽기를 없앨 조건), `docs/adr/0042` |
| `guard-comment-quotes/intent.md` | 78-82 | AI가 혼자 정한 것 | `docs/wiki/decisions/guard.md` |
| `guard-comment-quotes/intent.md` | 83-85 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `guard-comment-quotes/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/guard-commands.md`의 첫 문단 |
| `guard-comment-quotes/questions.md` | 5-9 | Q1 고치는 방법 | `docs/wiki/decisions/guard.md` |
| `guard-comment-quotes/questions.md` | 10-13 | Q2 고치는 범위 | `docs/wiki/decisions/guard.md` |
| `guard-comment-quotes/questions.md` | 14-17 | Q3 괄호 바로 뒤의 `#` | `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석", `docs/wiki/decisions/guard.md` |
| `guard-comment-quotes/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `guard-comment-quotes/cross-review.md` | 21-24 | 기준의 말을 실제에 맞춤 | `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석"(괄호 뒤의 `#`) |
| `guard-comment-quotes/cross-review.md` | 25-26 | 재기와 시험 이름 | `docs/wiki/lessons/guard.md` |
| `guard-comment-quotes/cross-review.md` | 27-28 | 빠진 꼴과 시간 기준 | 옮기지 않음: 시험에 들어 있음(`scripts/test/guard.test.mjs`) |
| `guard-comment-quotes/cross-review.md` | 29-31 | 읽기를 더할지, 범위 | `docs/wiki/decisions/guard.md` |
| `guard-grouped-commands/intent.md` | 1-6 | 제목, 상태, 종류 | `docs/wiki/decisions/guard.md`(정한 쪽: hyeonjun) |
| `guard-grouped-commands/intent.md` | 7-18 | 요약과 결정표 | `docs/wiki/architecture/guard-commands.md`의 "세 번 읽기", `docs/wiki/decisions/guard.md`. `env-files.mjs`를 고친다는 줄은 옮기지 않음: 구현에서 고치지 않음(93줄) |
| `guard-grouped-commands/intent.md` | 19-22 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `guard-grouped-commands/intent.md` | 23-37 | 무엇이 잘못됐나 | `docs/wiki/lessons/guard.md`(원인). 표의 꼴은 옮기지 않음: 모두 고쳤고 `scripts/test/guard.test.mjs`가 지킴 |
| `guard-grouped-commands/intent.md` | 38-39 | 뒤의 겹 | `docs/wiki/architecture/guard-commands.md`의 첫 문단 |
| `guard-grouped-commands/intent.md` | 40-51 | 고침 | `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석", "다른 명령을 실행하는 도구", "시간" |
| `guard-grouped-commands/intent.md` | 52-61 | 버린 방법 | `docs/wiki/decisions/guard.md` |
| `guard-grouped-commands/intent.md` | 62-69 | 실제 명령으로 잰 것 | `docs/wiki/lessons/guard.md` |
| `guard-grouped-commands/intent.md` | 70-73 | 달라지는 것, 그대로인 것, 남는 위험 | `docs/wiki/architecture/guard-commands.md`의 "막히는 평소 명령" |
| `guard-grouped-commands/intent.md` | 74-79 | 그때의 한계 | `docs/wiki/architecture/guard-commands.md`의 "읽지 못하는 것". 도구와 `case` 무늬는 옮기지 않음: 이미 고침(`docs/adr/0042`, `docs/adr/0043`) |
| `guard-grouped-commands/intent.md` | 80-85 | 그때의 범위 | `docs/wiki/decisions/guard.md`의 "아직 정하지 않은 것"(두 번째 막, T-121) |
| `guard-grouped-commands/intent.md` | 86-90 | ADR과 고칠 파일 | 옮기지 않음: 그때의 파일 목록. ADR은 썼음(`docs/adr/0025`) |
| `guard-grouped-commands/intent.md` | 91-97 | 구현에서 달라진 점 | `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석"과 "막히는 평소 명령" |
| `guard-grouped-commands/intent.md` | 98-104 | 사람이 정한 것 | `docs/wiki/decisions/guard.md` |
| `guard-grouped-commands/intent.md` | 105-110 | 겹치는 작업과 순서 | 옮기지 않음: 끝난 작업들의 순서 |
| `guard-grouped-commands/intent.md` | 111-117 | AI가 혼자 정한 것 | `docs/wiki/decisions/guard.md`, `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석" |
| `guard-grouped-commands/intent.md` | 118-120 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `guard-grouped-commands/cross-review.md` | 1-21 | 기획 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `guard-grouped-commands/cross-review.md` | 22-33 | 기획의 지적 | `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석", "다른 명령을 실행하는 도구", "시간" |
| `guard-grouped-commands/cross-review.md` | 34-36 | 사람에게 물은 것 | `docs/wiki/decisions/guard.md` |
| `guard-grouped-commands/cross-review.md` | 37-45 | 다른 방법 | `docs/wiki/decisions/guard.md`의 "아직 정하지 않은 것" |
| `guard-grouped-commands/cross-review.md` | 46-67 | 코드 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `guard-grouped-commands/cross-review.md` | 68-76 | 코드의 지적: 묶음, 값, 도구의 옵션, 두 배로 느려짐 | `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석", "다른 명령을 실행하는 도구", "시간" |
| `guard-grouped-commands/cross-review.md` | 77-79 | 지워도 통과하는 코드 | `docs/wiki/lessons/guard.md`, `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석"(남긴 코드) |
| `guard-grouped-commands/cross-review.md` | 80-81 | `unset $k` | `docs/wiki/architecture/guard-commands.md`의 "막히는 평소 명령" |
| `guard-grouped-commands/cross-review.md` | 82-91 | 다른 방법 | `docs/wiki/decisions/guard.md`(해석기로 바꾸기, 첫째 읽기를 없앨 조건) |
| `guard-grouped-commands/cross-review.md` | 92-105 | 고친 것의 둘째 검토 | `docs/wiki/architecture/guard-commands.md`의 "묶음과 주석". 낱낱의 꼴은 옮기지 않음: 모두 고쳤고 시험이 있음 |
| `guard-grouped-commands/cross-review.md` | 106-120 | 셋째 검토 | `docs/wiki/architecture/guard-commands.md`의 "막히는 평소 명령"(무늬의 이름), `docs/wiki/lessons/guard.md`. 나머지는 옮기지 않음: 고쳤거나 셋째 읽기가 읽음(`docs/adr/0042`) |
| `guard-missed-commands/intent.md` | 1-5 | 제목과 종류 | 옮기지 않음: 제목, 작업 종류, 인터뷰를 생략한 이유. 작업 줄은 `TASKS.md`에 있음 |
| `guard-missed-commands/intent.md` | 6-9 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 첫 문단 |
| `guard-missed-commands/intent.md` | 10-18 | 결정표: 배포와 게시 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "배포와 게시", `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/intent.md` | 19-19 | 결정표: 읽을 수 없는 패치 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치", `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/intent.md` | 20-22 | 결정표: 드문 도구, 워크스페이스 | `docs/wiki/architecture/guard-commands.md`의 도구 표와 "패키지 관리자", `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/intent.md` | 23-26 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `guard-missed-commands/intent.md` | 27-33 | 무엇이 잘못됐나 | `docs/wiki/lessons/guard.md`(원인). 낱낱의 꼴은 옮기지 않음: 모두 고쳤고 `scripts/test/guard.test.mjs`가 지킴 |
| `guard-missed-commands/intent.md` | 34-38 | 고침 1~3 | `docs/wiki/architecture/guard-deploys-and-patches.md` |
| `guard-missed-commands/intent.md` | 39-41 | 고침 4~5 | `docs/wiki/architecture/guard-commands.md`의 "다른 명령을 실행하는 도구"와 "패키지 관리자" |
| `guard-missed-commands/intent.md` | 42-49 | 버린 방법 | `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/intent.md` | 50-52 | 완료 조건 | `docs/wiki/lessons/guard.md` |
| `guard-missed-commands/intent.md` | 53-54 | 잘못 막힐 수 있는 것 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "막히는 평소 명령" |
| `guard-missed-commands/intent.md` | 55-63 | 그때의 범위 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "읽지 못하는 것", `docs/wiki/architecture/guard-commands.md`의 "읽지 못하는 것", `docs/wiki/decisions/guard.md`(T-121) |
| `guard-missed-commands/intent.md` | 64-67 | ADR을 새로 쓰기로 함 | 옮기지 않음: 했음(`docs/adr/0062`) |
| `guard-missed-commands/intent.md` | 68-72 | AI가 혼자 정한 것 | `docs/wiki/architecture/guard-deploys-and-patches.md`(`ntl`은 확인하지 않은 것에), `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/intent.md` | 73-75 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `guard-missed-commands/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 첫 문단 |
| `guard-missed-commands/questions.md` | 5-6 | 그때 쓴 명령의 수 | `docs/wiki/lessons/guard.md` |
| `guard-missed-commands/questions.md` | 7-24 | Q1~Q4 배포와 게시 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "배포와 게시"와 "옵션을 두 가지로 읽기", `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/questions.md` | 25-30 | Q5 파이프로 받은 패치 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치", `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/questions.md` | 31-34 | Q6 드문 도구 | `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/questions.md` | 35-39 | Q7 워크스페이스 | `docs/wiki/decisions/guard.md`(추천 a를 고르지 않음) |
| `guard-missed-commands/cross-review.md` | 1-13 | 자리 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `guard-missed-commands/cross-review.md` | 14-37 | 의견 | 옮기지 않음: 지적마다 아래 결정표에 있음. 배포 권한을 따로 두는 의견은 `docs/wiki/decisions/guard.md`의 "아직 정하지 않은 것" |
| `guard-missed-commands/cross-review.md` | 38-43 | 안내 글과 표 머리 | 옮기지 않음: 검토 양식의 글 |
| `guard-missed-commands/cross-review.md` | 44-47 | 게시, 읽을 수 없는 패치, `--dry-run` | `docs/wiki/architecture/guard-deploys-and-patches.md` |
| `guard-missed-commands/cross-review.md` | 48-48 | 비교의 방법 | `docs/wiki/lessons/guard.md` |
| `guard-missed-commands/cross-review.md` | 49-50 | `script`가 덮어쓰는 파일, `arch`의 옵션 | `docs/wiki/architecture/guard-commands.md`의 "다른 명령을 실행하는 도구" |
| `guard-missed-commands/cross-review.md` | 51-52 | 대상이 없는 패치, `vercel <폴더>` | `docs/wiki/architecture/guard-deploys-and-patches.md` |
| `guard-missed-commands/cross-review.md` | 53-53 | 무작위 시험 | `docs/wiki/lessons/guard.md` |
| `guard-missed-commands/cross-review.md` | 54-54 | 임시 폴더와 담은 폴더 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치" |
| `guard-missed-commands/cross-review.md` | 55-55 | `yarn workspaces foreach` | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자" |
| `guard-missed-commands/cross-review.md` | 56-58 | 고치기 전 결과, 시간, 제품 정책 | 옮기지 않음: 그때의 확인. 수는 `docs/adr/0062`에 있음 |
| `guard-missed-commands/cross-review.md` | 59-59 | 넓게 막을지 | `docs/wiki/decisions/guard.md` |
| `guard-missed-commands/cross-review.md` | 60-68 | 다른 방법: 배포 권한의 경계 | `docs/wiki/decisions/guard.md`의 "아직 정하지 않은 것" |
| `guard-package-runners/intent.md` | 1-5 | 제목과 종류 | 옮기지 않음: 제목, 작업 종류, 인터뷰를 생략한 이유. 작업 줄은 `TASKS.md`에 있음 |
| `guard-package-runners/intent.md` | 6-9 | 무엇·누구, 성공 기준 | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자" |
| `guard-package-runners/intent.md` | 10-19 | 결정표 | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자", `docs/wiki/decisions/guard.md` |
| `guard-package-runners/intent.md` | 20-23 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `guard-package-runners/intent.md` | 24-27 | 무엇이 잘못됐나 | `docs/wiki/lessons/guard.md` |
| `guard-package-runners/intent.md` | 28-37 | 고침 | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자"와 "세 번 읽기" |
| `guard-package-runners/intent.md` | 38-45 | 버린 방법 | `docs/wiki/decisions/guard.md` |
| `guard-package-runners/intent.md` | 46-48 | 완료 조건 | `docs/wiki/lessons/guard.md` |
| `guard-package-runners/intent.md` | 49-51 | 잘못 막힐 수 있는 것 | `docs/wiki/architecture/guard-commands.md`의 "막히는 평소 명령" |
| `guard-package-runners/intent.md` | 52-61 | 그때의 범위 | `docs/wiki/architecture/guard-commands.md`의 "읽지 못하는 것". 게시와 배포 도구, `yarn workspace`, `corepack`, 드문 도구의 대부분, 워크스페이스 폴더는 옮기지 않음: 뒤에 고침(`docs/adr/0062`) |
| `guard-package-runners/intent.md` | 62-65 | ADR을 새로 쓰기로 함 | 옮기지 않음: 했음(`docs/adr/0046`) |
| `guard-package-runners/intent.md` | 66-70 | AI가 혼자 정한 것 | `docs/wiki/decisions/guard.md`, `docs/wiki/architecture/guard-commands.md`의 "확인하지 않은 것" |
| `guard-package-runners/intent.md` | 71-73 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `guard-package-runners/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/guard-commands.md`의 첫 문단 |
| `guard-package-runners/questions.md` | 5-6 | 그때 쓴 명령의 수 | 옮기지 않음: 남는 `product/features/guard-package-runners/progress.md`에 있음 |
| `guard-package-runners/questions.md` | 7-14 | Q1~Q2 버전, 도구의 범위 | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자", `docs/wiki/decisions/guard.md` |
| `guard-package-runners/questions.md` | 15-18 | Q3 실행 낱말 없는 꼴 | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자", `docs/wiki/decisions/guard.md` |
| `guard-package-runners/questions.md` | 19-23 | Q4 드문 도구 | `docs/wiki/decisions/guard.md`. 대부분 뒤에 넣음(`docs/adr/0062`) |
| `guard-package-runners/questions-review.md` | 1-9 | 배포 규칙에 없는 도구 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "배포와 게시", `docs/wiki/decisions/guard.md`. 새 작업으로 남겼고 뒤에 고침(`docs/adr/0062`) |
| `guard-package-runners/cross-review.md` | 1-22 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `guard-package-runners/cross-review.md` | 23-23 | 실행 낱말 없는 다른 명령 | `docs/wiki/architecture/guard-commands.md`의 "읽지 못하는 것" |
| `guard-package-runners/cross-review.md` | 24-27 | `bun --cwd`, 옵션의 경계, `run` 뒤의 옵션, 버전의 따옴표 | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자" |
| `guard-package-runners/cross-review.md` | 28-28 | 버전 정규식 | `docs/wiki/architecture/guard-commands.md`의 "패키지 관리자", `docs/wiki/decisions/guard.md` |
| `guard-package-runners/cross-review.md` | 29-30 | 섞은 시험, 수를 남길 곳 | 옮기지 않음: 시험과 `docs/adr/0046`에 있음 |
| `guard-package-runners/cross-review.md` | 31-31 | `yarn npm publish` | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "배포와 게시" |
| `guard-package-runners/cross-review.md` | 32-34 | 규칙에 없는 도구, 범위 | `docs/wiki/decisions/guard.md` |
| `entry-through-link/intent.md` | 1-6 | 제목, 상태, 계기 | `docs/wiki/decisions/guard.md`(정한 쪽), `docs/wiki/lessons/guard.md`(계기) |
| `entry-through-link/intent.md` | 7-18 | 요약과 결정표 | `docs/wiki/architecture/script-entry-points.md`, `docs/wiki/decisions/guard.md` |
| `entry-through-link/intent.md` | 19-21 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `entry-through-link/intent.md` | 22-25 | 무엇 1~2: 판정과 테스트 | `docs/wiki/architecture/script-entry-points.md` |
| `entry-through-link/intent.md` | 26-28 | 무엇 3~4: 다른 시험과 CHANGELOG | 옮기지 않음: 했음. 그때 고칠 파일의 목록 |
| `entry-through-link/intent.md` | 29-32 | 왜 | `docs/wiki/architecture/script-entry-points.md`, `docs/wiki/lessons/guard.md` |
| `entry-through-link/intent.md` | 33-38 | 그때의 범위 | `docs/wiki/architecture/script-entry-points.md`의 "다루지 않는 것" |
| `entry-through-link/intent.md` | 39-42 | 용어: 진입점 | `docs/wiki/architecture/script-entry-points.md` |
| `entry-through-link/intent.md` | 43-47 | 결정: 얇은 파일로 나누지 않음 | `docs/wiki/decisions/guard.md` |
| `entry-through-link/intent.md` | 48-51 | AI가 혼자 정한 것: 없는 패치 | 옮기지 않음: 그때 없던 파일을 보지 못했다는 말. 지금 쓸 데가 없음 |
| `entry-through-link/intent.md` | 52-54 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `entry-through-link/questions.md` | 1-8 | 배경 | `docs/wiki/architecture/script-entry-points.md`, `docs/wiki/lessons/guard.md` |
| `entry-through-link/questions.md` | 9-9 | 판정 방법 | `docs/wiki/decisions/guard.md` |
| `entry-through-link/questions.md` | 10-10 | 다시 생기지 않게 | `docs/wiki/architecture/script-entry-points.md`, `docs/wiki/decisions/guard.md` |
| `entry-through-link/questions.md` | 11-11 | 빈칸·한글 폴더 | `docs/wiki/architecture/script-entry-points.md`, `docs/wiki/decisions/guard.md` |
| `entry-through-link/questions.md` | 12-13 | 곳의 수를 바로잡음 | 옮기지 않음: 그때의 수. 지금은 테스트가 스스로 찾음 |
| `entry-through-link/cross-review.md` | 1-20 | 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `entry-through-link/cross-review.md` | 21-25 | 테스트의 범위와 격리 | `docs/wiki/architecture/script-entry-points.md`의 "지키는 테스트" |
| `entry-through-link/cross-review.md` | 26-26 | `proveBin`의 주석 | 옮기지 않음: 했음 |
| `entry-through-link/cross-review.md` | 27-29 | 다른 방법: 얇은 파일, `pwd -P` | `docs/wiki/decisions/guard.md` |
| `patch-through-link/intent.md` | 1-5 | 제목과 종류 | 옮기지 않음: 제목, 작업 종류, 인터뷰를 생략한 이유. 작업 줄은 `TASKS.md`에 있음 |
| `patch-through-link/intent.md` | 6-16 | 요약과 결정표 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치", `docs/wiki/decisions/guard.md`. 바깥 폴더를 다루지 않는다는 말은 옮기지 않음: 뒤에 고침(`docs/adr/0062`) |
| `patch-through-link/intent.md` | 17-20 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `patch-through-link/intent.md` | 21-31 | 무엇이 잘못됐나 | `docs/wiki/lessons/guard.md`. 표의 꼴은 옮기지 않음: 고쳤고 `scripts/test/guard.test.mjs`가 지킴 |
| `patch-through-link/intent.md` | 32-37 | 고침 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치" |
| `patch-through-link/intent.md` | 38-39 | 지금 막는 꼴을 지키는 시험 | `docs/wiki/lessons/guard.md` |
| `patch-through-link/intent.md` | 40-47 | 버린 방법 | `docs/wiki/decisions/guard.md` |
| `patch-through-link/intent.md` | 48-51 | 그때의 범위: 바깥 폴더, 폴더 옵션의 꼴 | 옮기지 않음: 뒤에 고침(`docs/adr/0062`) |
| `patch-through-link/intent.md` | 52-53 | 그때의 범위: 밖을 가리키는 링크 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치" |
| `patch-through-link/intent.md` | 54-58 | 용어 | 옮기지 않음: 빈 표 |
| `patch-through-link/intent.md` | 59-62 | 결정은 progress.md에 | 옮기지 않음: 남는 `progress.md`에 있음 |
| `patch-through-link/intent.md` | 63-66 | ADR을 만들지 않음 | `docs/wiki/decisions/guard.md` |
| `patch-through-link/intent.md` | 67-69 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `patch-through-link/questions.md` | 1-4 | 배경 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 첫 문단 |
| `patch-through-link/questions.md` | 5-8 | Q1 안팎을 보는 기준 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치", `docs/wiki/decisions/guard.md` |
| `patch-through-link/questions.md` | 9-12 | Q2 바깥 폴더 | `docs/wiki/decisions/guard.md`. 뒤에 고침(`docs/adr/0062`) |
| `patch-through-link/cross-review.md` | 1-13 | 자리 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `patch-through-link/cross-review.md` | 14-32 | 의견 | 옮기지 않음: 지적마다 아래 결정표에 있음 |
| `patch-through-link/cross-review.md` | 33-38 | 안내 글과 표 머리 | 옮기지 않음: 검토 양식의 글 |
| `patch-through-link/cross-review.md` | 39-42 | 기준의 말, 회귀 시험, 새 작업 | `docs/wiki/lessons/guard.md`(고치기 전에도 통과하는 확인). 나머지는 옮기지 않음: 기획의 글을 고친 것 |
| `patch-through-link/cross-review.md` | 43-43 | 없거나 풀 수 없는 경로 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치" |
| `patch-through-link/cross-review.md` | 44-44 | 성공 기준을 좁힘 | 옮기지 않음: 기획의 글을 고친 것 |
| `patch-through-link/cross-review.md` | 45-45 | `gitTop`을 두기로 함 | `docs/wiki/architecture/guard-deploys-and-patches.md`의 "패치", `docs/wiki/decisions/guard.md` |
| `patch-through-link/cross-review.md` | 46-49 | 함수, 시험의 방법 | 옮기지 않음: 코드와 시험에 있음 |
| `patch-through-link/cross-review.md` | 50-58 | 다른 방법 | `docs/wiki/decisions/guard.md` |
| `protected-approve/intent.md` | 1-11 | 상태와 변경 이력 | `docs/wiki/decisions/guard.md`, `docs/adr/0007` |
| `protected-approve/intent.md` | 12-24 | 한 장 요약 | `docs/wiki/architecture/protected-approval.md` |
| `protected-approve/intent.md` | 25-43 | 확인 창 | `docs/wiki/architecture/protected-approval.md`의 첫 문단과 "규칙" |
| `protected-approve/intent.md` | 44-54 | 허락 방식 | `docs/wiki/architecture/protected-approval.md`의 "흐름"과 "규칙" |
| `protected-approve/intent.md` | 55-59 | 왜 | `docs/wiki/decisions/guard.md`, `docs/adr/0007` |
| `protected-approve/intent.md` | 60-67 | 그때의 범위 | `docs/wiki/architecture/protected-approval.md`의 "한계" |
| `protected-approve/intent.md` | 68-72 | 용어 | `docs/wiki/architecture/protected-approval.md`의 첫 문단 |
| `protected-approve/intent.md` | 73-85 | 결정 | `docs/wiki/decisions/guard.md`, `docs/wiki/architecture/protected-approval.md` |
| `protected-approve/intent.md` | 86-93 | 성공 기준 | `docs/wiki/architecture/protected-approval.md`의 "규칙" |
| `protected-approve/intent.md` | 94-101 | AI가 혼자 정한 것 | `docs/wiki/architecture/protected-approval.md`의 "규칙"과 ⚠ 목록, `docs/wiki/decisions/guard.md` |
| `protected-approve/intent.md` | 102-106 | 되돌리기 어려운 결정 | `docs/wiki/decisions/guard.md`, `docs/adr/0007` |
| `protected-approve/intent.md` | 107-113 | 디자인과 개발 스택 | 옮기지 않음: 디자인을 생략했다는 말과 폴더 이름뿐 |
| `protected-approve/cross-review.md` | 1-22 | 기획 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `protected-approve/cross-review.md` | 23-31 | 패치를 창에 묻는 방식의 지적 | `docs/wiki/decisions/guard.md`(버린 이유). 낱낱은 옮기지 않음: 그 방식을 만들지 않음(`docs/adr/0007`) |
| `protected-approve/cross-review.md` | 32-32 | ⚠ 목록이 좁음 | `docs/wiki/architecture/protected-approval.md` |
| `protected-approve/cross-review.md` | 33-37 | 기준과 시험의 글 | 옮기지 않음: 그때 기준의 글을 고친 것. `acceptance.json`이 남음 |
| `protected-approve/cross-review.md` | 38-40 | 사람에게 물은 것 | `docs/wiki/decisions/guard.md` |
| `protected-approve/cross-review.md` | 41-43 | 승인 피로, 공식 통로 | `docs/wiki/architecture/protected-approval.md`의 "한계", `docs/wiki/decisions/guard.md` |
| `protected-approve/cross-review.md` | 44-52 | 다른 방법 | `docs/wiki/decisions/guard.md` |
| `protected-approve/cross-review.md` | 53-74 | 코드 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `protected-approve/cross-review.md` | 75-80 | 사람이 있는 세션, 분류기, mod, ⚠ 목록, 철자, 자율 기록 | `docs/wiki/architecture/protected-approval.md`의 "규칙", "한계", "확인하지 않은 것" |
| `protected-approve/cross-review.md` | 81-86 | 시험의 단언과 커밋 | 옮기지 않음: 시험에 있거나 그때의 커밋 순서 |
| `protected-approve/cross-review.md` | 87-95 | 다른 방법: 표 하나, `permissions.ask` | `docs/wiki/decisions/guard.md` |
| `protected-table/intent.md` | 1-5 | 상태와 계기 | `docs/wiki/decisions/guard.md`(정한 쪽) |
| `protected-table/intent.md` | 6-18 | 요약과 결정표 | `docs/wiki/architecture/protected-approval.md`의 보호 경로 표와 ⚠ 목록, `docs/wiki/decisions/guard.md` |
| `protected-table/intent.md` | 19-21 | 가리키는 말 | 옮기지 않음: 아래 절을 가리키는 말과 "없음" |
| `protected-table/intent.md` | 22-28 | 무엇 | `docs/wiki/architecture/protected-approval.md`의 보호 경로 표와 ⚠ 목록 |
| `protected-table/intent.md` | 29-33 | 왜 | `docs/wiki/decisions/guard.md` |
| `protected-table/intent.md` | 34-40 | 그때의 범위 | `docs/wiki/architecture/protected-approval.md`의 "한계", `docs/wiki/decisions/guard.md`의 "아직 정하지 않은 것"(T-058, T-052) |
| `protected-table/intent.md` | 41-48 | 용어, 가리키는 말 | 옮기지 않음: "없음"과 다른 파일을 가리키는 말 |
| `protected-table/intent.md` | 49-53 | AI가 혼자 정한 것 | `docs/wiki/architecture/protected-approval.md`의 ⚠ 목록(입구마다 한 번, 흔적) |
| `protected-table/intent.md` | 54-56 | 되돌리기 어려운 결정 | 옮기지 않음: "없음"이라고만 적힌 절 |
| `protected-table/questions.md` | 1-4 | 배경 | `docs/wiki/decisions/guard.md` |
| `protected-table/questions.md` | 5-8 | ④ 합집합, ② 표의 칸, ③ `PROTECTED` | `docs/wiki/decisions/guard.md` |
| `protected-table/cross-review.md` | 1-20 | 기획 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `protected-table/cross-review.md` | 21-24 | 복사본의 격리, 통과한 시험의 수, 일찍 끝난 입구, 예외 | `docs/wiki/lessons/guard.md`, `docs/wiki/architecture/protected-approval.md` |
| `protected-table/cross-review.md` | 25-27 | `guard: false` 행, 행마다 검사, 머리말 | `docs/wiki/architecture/protected-approval.md`. 하위 폴더의 틈은 `docs/wiki/architecture/protected-approval.md`의 "한계" |
| `protected-table/cross-review.md` | 28-29 | ④를 미루기, 정적 검사 | `docs/wiki/decisions/guard.md` |
| `protected-table/cross-review.md` | 30-51 | 코드 검토의 자리와 안내 글 | 옮기지 않음: 그 검토의 자리와 인원. 검토 방식은 지금 다름(`docs/adr/0022`, `docs/adr/0047`) |
| `protected-table/cross-review.md` | 52-52 | 흔적을 확인하지 않는 입구 | `docs/wiki/lessons/guard.md` |
| `protected-table/cross-review.md` | 53-57 | 줄바꿈, 이름, 번호 | 옮기지 않음: 그때 고친 글과 작업 번호 |
| `protected-table/cross-review.md` | 58-65 | 다른 방법: glob별 맵 | `docs/wiki/decisions/guard.md` |
| `three-security-findings/intent.md` | 1-7 | 보안 지적 3건 수정 | 옮기지 않음: 내용 없음. 공개 저장소라 적지 않는다는 말뿐이고 남는 `acceptance.json`과 `TASKS.md`의 T-185가 더 자세함 |
