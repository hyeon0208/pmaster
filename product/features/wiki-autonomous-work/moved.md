# 원본의 어느 줄이 어디로 갔나

원본은 커밋 13624f5의 `docs/topics/autonomous-work.md`(304줄)이다. 1~8번째 줄은 머리말이고, 그 `paths` 네 개는 `docs/wiki/architecture/autonomous-runner.md`가 그대로 갖는다. "바꾼 것"이 비어 있으면 문장을 그대로 옮기고 "위", "아래" 같은 자리 표시만 고쳤다. 빈 줄과 제목은 뒤의 줄에 붙여 세었다.

견본(`product/features/service-wiki/sample/`)의 5쪽은 `docs/wiki/`의 정책, 기능, 결정, 배운 점, 실행기 쪽에 들어갔고, 원본보다 오래된 문장은 원본을 따랐다.

13624f5 뒤에 main이 원본에 더한 한 줄(T-098, "의존성 설치"의 `cp` 세 가지 방법)도 `docs/wiki/architecture/autonomous-sessions.md`에 그대로 옮겼다.

| 원본 줄 | 내용 | 바꾼 것 | 옮긴 곳 |
|---|---|---|---|
| 9-11 | 자율 작업: 자기 전에 사람이 /pmx-auto <범위>를 치고 [시작]을 고르면,  | 사용법은 `docs/wiki/features/autonomous-work.md`에도 짧게 적음 | `docs/wiki/architecture/autonomous-runner.md` |
| 12-39 | 흐름 |  | `docs/wiki/architecture/autonomous-runner.md` |
| 40-44 | 누가 무엇을 하나: 역할  어디서  하는 일  못 하는 일 |  | `docs/wiki/architecture/autonomous-runner.md` |
| 45 | 누가 무엇을 하나: hook scripts/lib/auto/hook | 46줄에 잘못 붙어 있던 다섯째 칸을 제자리(hook의 "못 하는 일")로 옮김 | `docs/wiki/architecture/autonomous-runner.md` |
| 46 | 누가 무엇을 하나: 시작한 창  사람의 대화 창  [시작] 뒤 scripts/pmx-auto | 다섯째 칸을 45줄로 옮김 | `docs/wiki/architecture/autonomous-runner.md` |
| 47-49 | 누가 무엇을 하나: 실행기 scripts/lib/auto/main |  | `docs/wiki/architecture/autonomous-runner.md` |
| 50-57 | 함께 만들기 |  | `docs/wiki/architecture/autonomous-parallel.md` |
| 58 | 함께 만들기: 실행기의 오류 | 새 코드가 지킬 문장은 `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일을 고칠 때든 지킬 것"으로 옮김 | `docs/wiki/architecture/autonomous-parallel.md` |
| 59-66 | 함께 만들기 |  | `docs/wiki/architecture/autonomous-parallel.md` |
| 67-70 | 실행기가 origin에 닿는 길: 실행기는 첫 리더가 일하기 전에 자기 저장소 | 새 코드가 지킬 문장은 `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일을 고칠 때든 지킬 것"으로 옮김 | `docs/wiki/architecture/autonomous-parallel.md` |
| 71-74 | 머지 판정: 하나라도 빠지면 머지하지 않는다 | 한 문장을 번호 붙인 조건 10개로 나눔 | `docs/wiki/policy/autonomous-merge.md` |
| 75-82 | 머지 판정 |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 83 | 머지 판정: 아주 작은 변경 | 10줄 예외의 조건은 대부분 `docs/wiki/policy/autonomous-merge.md`로 옮김 | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 84 | 머지 판정: main 읽기 | `ORIGIN_MAIN`을 쓴다는 말을 붙임. 새 코드가 지킬 문장은 `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일을 고칠 때든 지킬 것"으로 옮김 | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 85 | 머지 판정: 리베이스가 겹치면 |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 86-89 | 머지 판정 |  | `docs/wiki/architecture/autonomous-judging.md` |
| 90 | 머지 판정: 이 폴더들에서 git은 사람의 홈이나 컴퓨터 전체의 git 설정, GIT | 새 코드가 지킬 문장은 `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일을 고칠 때든 지킬 것"으로 옮김 | `docs/wiki/architecture/autonomous-judging.md` |
| 91 | 머지 판정: 이 폴더들이 사람에게서 받는 것 | 새 코드가 지킬 문장은 `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일을 고칠 때든 지킬 것"으로 옮김 | `docs/wiki/architecture/autonomous-judging.md` |
| 92-99 | 머지 판정 |  | `docs/wiki/architecture/autonomous-judging.md` |
| 100 | 머지 판정: 보류 이유는 공개 이슈에 실릴 수 있으므로 git이 한 말에서 이 컴퓨터 | 새 코드가 지킬 문장은 `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일을 고칠 때든 지킬 것"으로 옮김 | `docs/wiki/architecture/autonomous-judging.md` |
| 101-102 | 머지 판정: 그 폴더는 사람의 저장소를 모르므로 실행기가 알려 준다 |  | `docs/wiki/architecture/autonomous-judging.md` |
| 103-104 | 머지 판정: 자율 작업 세션 |  | `docs/wiki/architecture/autonomous-sessions.md` |
| 105 | 머지 판정: 새 코드가 커밋의 내용을 판정에 쓰면 this |  | `docs/wiki/architecture/autonomous-runner.md` |
| 106-108 | 머지 판정: 진짜 커밋 읽기 |  | `docs/wiki/architecture/autonomous-judging.md` |
| 109 | 머지 판정: 되돌리기 |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 110-111 | 머지 판정: 치명적 지적은 다음 회차에서 Claude 검토자가 근거를 대고 "고침"  |  | `docs/wiki/architecture/autonomous-review.md` |
| 112 | 머지 판정: 검토자 | 크기마다의 인원과 위험한 작업의 예외는 `docs/wiki/policy/autonomous-merge.md`로 옮김. 거기에 "10줄 이하의 0명은 범위와 상관없다"를 더함(코드 `roundPlan`에서 확인) | `docs/wiki/architecture/autonomous-review.md` |
| 113 | 머지 판정: 검토자 수의 기본값 | 인원은 `docs/wiki/policy/autonomous-merge.md`로 옮김 | `docs/wiki/architecture/autonomous-review.md` |
| 114-120 | 머지 판정 |  | `docs/wiki/architecture/autonomous-review.md` |
| 121-128 | 머지 판정 | 123줄 "위의 두 판정"을 "바로 위의 두 판정"으로, 125줄에 흐름 그림의 링크 | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 129-134 | 머지 판정 |  | `docs/wiki/architecture/autonomous-resume.md` |
| 135-144 | 검토자의 답을 세는 조건 |  | `docs/wiki/architecture/autonomous-review.md` |
| 145-163 | main 보호 규칙 |  | `docs/wiki/architecture/autonomous-start.md` |
| 164-172 | 시작 승인 |  | `docs/wiki/architecture/autonomous-start.md` |
| 173-182 | 끝을 알리기 |  | `docs/wiki/architecture/autonomous-start.md` |
| 183-187 | 글의 언어: PR 본문 |  | `docs/wiki/architecture/autonomous-start.md` |
| 188 | 글의 언어: 사람에게 보이는 글 | 새 코드가 지킬 문장은 `docs/wiki/architecture/autonomous-runner.md`의 "어느 파일을 고칠 때든 지킬 것"으로 옮김 | `docs/wiki/architecture/autonomous-start.md` |
| 189-194 | 글의 언어 |  | `docs/wiki/architecture/autonomous-start.md` |
| 195-198 | 판정 장치 고정: 시작할 때 scripts/, hook |  | `docs/wiki/architecture/autonomous-runner.md` |
| 199-228 | 재개 |  | `docs/wiki/architecture/autonomous-resume.md` |
| 229 | 재개: guard는 어느 세션에서든 agent가 refs/pmx-auto/에 p | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-resume.md` |
| 230 | 재개: PR을 연 직후 꺼졌으면 번호가 봉인에 없다 |  | `docs/wiki/architecture/autonomous-resume.md` |
| 231-239 | 통과하지 못한 고정 검사의 로그 |  | `docs/wiki/architecture/autonomous-sessions.md` |
| 240-250 | 의존성 설치 |  | `docs/wiki/architecture/autonomous-sessions.md` |
| 251-263 | 상태 파일 |  | `docs/wiki/architecture/autonomous-runner.md` |
| 264-265 | 상태 파일: 작업 폴더는 ~/ | 긴 문단을 항목으로 나눔 | `docs/wiki/architecture/autonomous-sessions.md` |
| 266-269 | 알려진 한계: AI가 tmux 같은 도구로 띄워 조종하는 대화 창은 hook이 사람의  | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-start.md` |
| 270 | 알려진 한계: 자동 모드는 프롬프트에 적힌 위험한 명령을 막지 않는다 | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-sessions.md` |
| 271 | 알려진 한계: 기능을 없애는 작업의 "검토자 5명이 확인한 삭제 목록" 예외는 아직 없 |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 272 | 알려진 한계: 허락된 리더가 node -e처럼 guard가 읽지 못하는 방법으로 쓰는  | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-sessions.md` |
| 273-274 | 알려진 한계: 위험한 작업은 경로와 risky |  | `docs/wiki/architecture/autonomous-review.md` |
| 275-278 | 알려진 한계 |  | `docs/wiki/architecture/autonomous-start.md` |
| 279 | 알려진 한계: 범위·인원·페르소나의 바뀐 실행기 동작은 단위 테스트로만 확인했고, 실제 |  | `docs/wiki/architecture/autonomous-review.md` |
| 280 | 알려진 한계: 고정 검사기 전의 기준 판정과 추적 설정을 뺀 git 설정 비교는 가짜  |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 281-282 | 알려진 한계: 제한 시간·정지·남은 프로세스에 claude를 묶음째 끊는 것 |  | `docs/wiki/architecture/autonomous-sessions.md` |
| 283 | 알려진 한계: 정지했을 때 이미 도는 검토자는 끊지 않고 끝나기를 기다린다 |  | `docs/wiki/architecture/autonomous-review.md` |
| 284-286 | 알려진 한계: 빠른 절차 |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 287 | 알려진 한계: 기준 쓰기 막기 | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 288 | 알려진 한계: 재개 때의 확인은 바꾸기를 더 어렵게 할 뿐이다 | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-resume.md` |
| 289-290 | 알려진 한계: 봉인 |  | `docs/wiki/architecture/autonomous-resume.md` |
| 291 | 알려진 한계: main을 정확한 이름으로 읽는 것은 가짜 gh·claude로만 확인했다 | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 292-293 | 알려진 한계: 따로 만든 저장소에서 판정하는 것 |  | `docs/wiki/architecture/autonomous-judging.md` |
| 294 | 알려진 한계: fetch 설정에서 main을 뺀 저장소에서는 이 컴퓨터의 추적 ref가 |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 295 | 알려진 한계: 리더 세션의 기획 리뷰가 승인 범위를 쓰는 것은 PMX_AUTO_RUN을 | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-review.md` |
| 296 | 알려진 한계: 구독 중인 Codex는 가짜 codex로만 확인했고, 실제 밤샘 실행에서 | 넘어가는 방법을 빼고 막지 못하는 것과 작업 번호만 옮김 | `docs/wiki/architecture/autonomous-review.md` |
| 297-299 | 알려진 한계: 작업 목록의 depends는 앞 작업이 머지되지 않으면 이 작업이 의미  |  | `docs/wiki/architecture/autonomous-parallel.md` |
| 300 | 알려진 한계: 새 작업 폴더는 GitHub 로그인 없이 만든다 |  | `docs/wiki/architecture/autonomous-sessions.md` |
| 301 | 알려진 한계: 도는 실행은 시작할 때의 설정만 쓰지만, 재개하면 그때 사람의 홈에 있는 |  | `docs/wiki/architecture/autonomous-parallel.md` |
| 302 | 알려진 한계: 실행기가 조상인지는 ps로 본다 |  | `docs/wiki/architecture/autonomous-sessions.md` |
| 303 | 알려진 한계: 보호 규칙 없이 시작하는 것 |  | `docs/wiki/architecture/autonomous-merge-gate.md` |
| 304 | 알려진 한계: Windows의 잠자기 막기는 시험하지 않았다 |  | `docs/wiki/architecture/autonomous-sessions.md` |
