---
description: 새 버전 가져오기, 설치 기록, 쌓이는 기록과 문서 읽기, 작업 목록과 이어 하기를 만들며 겪은 문제와 원인, 고칠 때와 시험을 쓸 때 지킬 것
---
# 업데이트, 기록 정리, 이어 하기에서 배운 점

지금 동작은 [새 버전 가져오기](../architecture/pmx-update.md), [그 안전장치](../architecture/pmx-update-safety.md), [쌓이는 기록](../architecture/records.md), [문서 guard](../architecture/docs-guard.md), [작업 목록과 이어 하기](../architecture/status-and-resume.md)에, 고른 이유는 [결정](../decisions/update-and-records.md)에 있다.

## 겪은 일

| 겪은 일 | 원인 | 바꾼 것 | 원본 기능 |
|---|---|---|---|
| guard가 업데이트 명령을 해석하게 했더니 검토마다 틈이 나오거나 평소 명령이 막힘 | 셸 글의 해석은 끝이 없음 | 설계를 바꿈: 스크립트가 AI 세션에서 스스로 거절하고, 해석은 뺌 | `pmx-update` |
| 진짜 v1.0.0 프로젝트를 업데이트하자 넷이 깨짐: 옛 답변 파일, 없는 문서 목차, 옛 연결의 계획, 둘로 겹친 `AGENTS.md` | 만든 프로젝트로만 시험함 | 넷을 고치고 진짜 옛 버전의 업데이트를 테스트로 둠 | `pmx-update` |
| 원본 주소의 토큰이 커밋되는 기록에 들어감(검토에서 찾음) | 주소를 그대로 적음 | 사용자 정보와 질의를 떼고 적음 | `pmx-update` |
| 다른 worktree를 모두 지키자 판정과 검사 만들기의 임시 사본이 막힘 | 지킬 곳을 넓게 잡음 | 업데이트 준비 worktree만 지킴 | `pmx-update` |
| 문서만 쓰는 명령이 막히고, 긴 `*`에서 guard가 몇 초씩 걸림 | 정규식으로 명령 전체를 봄 | 셸 낱말로 나눠 보고, 이어진 `*`는 하나로 봄. 뒤에 첫 줄의 해석과 함께 뺌 | `pmx-update` |
| 설치 기록의 지문 한 줄을 비밀값으로 잡아 새 프로젝트와 연결 PR이 막힘 | 파일 이름에 `secret`이 있고 뒤에 긴 값이 옴. 무작위 지문의 99.7%가 걸림 | 검사가 아니라 기록의 꼴을 고침 | `installed-json-alarm` |
| 업데이트를 되돌려도 걸리지 않는다고 문서에 틀리게 적음(검토에서 찾음) | 되돌리면 옛 꼴의 줄이 새 커밋에 들어감 | 문장을 고침 | `installed-json-alarm` |
| 화면 사진 폴더가 최근 5개에 들어 실행 기록을 밀어냄 | 폴더를 한데 셈 | 실행과 그 밖의 폴더를 따로 셈 | `records-cleanup` |
| 실행이 만들지 않은 폴더도 실행으로 셈(검토에서 찾음) | 폴더 이름만 봄 | 진짜 실행만 세고 guard가 증거 폴더를 지킴 | `records-cleanup` |
| 결과가 아직 없는 Read를 읽은 것으로 침(검토에서 찾음) | 부른 것만 봄 | 부른 것과 결과를 번호로 이음 | `records-cleanup` |
| 두 hook이 함께 돌면 횟수가 사라짐 | 읽기는 잠금 밖, 쓰기만 안전하게 함 | 잠근 채로 읽고 씀 | `records-cleanup` |
| 메모리가 작으면 문서 guard가 죽고, 죽은 hook은 막지 않음 | 수백 MB의 대화 기록을 통째로 읽음 | 마지막 요약 뒤만 조각으로 읽음. 요약된 119~151MB에서 371~696ms가 21~44ms가 됨 | `records-cleanup-fixes` |
| 커밋 안 한 파일의 이름 첫 글자가 잘리고, 한글 이름이 깨짐(검토에서 찾음) | `git status --porcelain`의 출력을 다듬음, git이 이름을 바꿔 적음 | `-z`로 읽고 다듬지 않음 | `resume-and-list` |
| 반영한 작업이 세션마다 "반영 대기"로 나옴 | squash로 합치면 브랜치가 늘 앞서 있음 | base의 `TASKS.md`가 완료인지로 봄 | `resume-and-list` |
| 같은 기능의 앞 작업 기록 때문에 단계를 건너뜀 | 기록이 어느 작업의 것인지 모름 | `task:` 줄부터 셈 | `resume-and-list` |
| 끝난 작업의 남은 브랜치가 진행 중으로 보임 | 브랜치 이름으로 짐작함 | 걸러 내고, 뒤에 기록으로 바꿈 | `resume-and-list`, `stage-records` |
| 판정 뒤 진행 기록만 커밋해도 판정이 사라짐 | 판정을 커밋 번호에 묶음 | 내용의 해시에 묶음 | `resume-and-list` |
| 글 속에 인용한 `approved:`가 코드를 쓰게 엶 | 줄의 어디에 있든 셈 | 날짜로 시작하는 목록 줄만 셈 | `resume-and-list` |
| 기획 중인 작업을 `main`에서 찾지 못함(검토에서 찾음) | `TASKS.md`의 변경이 아직 커밋되지 않음 | worktree의 파일을 디스크에서 읽음 | `stage-records` |
| 한 번의 입력 안에서 시작한 작업의 기록이 없음 | 입력 hook은 모델의 차례 앞에 돎 | Stop hook도 씀 | `stage-records` |
| 하위 프로젝트의 같은 작업 번호가 서로 덮음(검토에서 찾음) | 번호만으로 파일을 정함 | 폴더 이름을 앞에 붙임 | `stage-records` |
| 기준을 더했다가 머지가 거절됨 | 자율 작업의 기준은 첫 커밋에 고정됨 | 기준에서 빼고 보통 테스트로 남김 | `stage-records` |

## 고칠 때

- 검토마다 같은 자리에서 새 틈이 나오면 더 고치지 말고 설계를 바꾼다.
- 막는 규칙은 막지 말아야 할 평소 명령과, 다른 흐름(판정, 검사 만들기, 병렬 작업)이 쓰는 폴더로도 시험한다.
- 상태 파일을 읽고 고쳐 쓰면 읽기부터 잠근다.
- hook이 불러오는 파일을 새로 만들면 `scripts/lib/protected-paths.mjs`의 목록에도 넣는다. 빠지면 있는 검사가 잡는다.
- git이 준 파일 이름은 `-z`로 읽는다.
- 승인된 기준의 글을 고치려면 사람의 승인이 필요하고, 자율 작업은 고칠 수 없다. 동작을 정한 뒤 정확히 적는다. 동작과 다른 글 두 곳이 [쌓이는 기록](../architecture/records.md)의 "한계"에 남아 있다.

## 시험을 쓸 때

- 옛 버전에서 오는 길은 진짜 옛 태그로 만든 프로젝트로 시험한다.
- 비밀값 검사의 가짜 값은 실행할 때 조립하는 **정해진** 값으로 쓴다. 무작위 값은 0.3%쯤 잡히지 않아 가끔 실패한다. gitleaks가 없으면 개인 컴퓨터에서는 건너뛰고 CI에서는 실패하게 한다.
- 기록의 꼴이 바뀌면 기대값을 고친다. 도우미가 차이를 떼어 가리게 하지 않는다.
- `--test-name-pattern`은 맞는 테스트가 없어도 통과한다. 새 기준이면 verify의 red 검사가 "이미 통과"로 잡는다.
- 빠르게 고친 코드는 옛 코드와 결과를 견준다. 대화 기록 읽기는 실제 기록 5개, 횟수 세기는 무작위 순서 75,000번에서 같았다.
- 세션 시작 hook의 테스트는 빈 HOME으로 돌린다. 그 사람의 스킬에 따라 결과가 달라진다.

원본: `product/features/<원본 기능>/`의 기획서, 검토 기록과 진행 기록(커밋 99839c5b): `product/features/pmx-update/`, `product/features/pmx-update-followups/`, `product/features/installed-json-alarm/`, `product/features/records-cleanup/`, `product/features/records-cleanup-fixes/`, `product/features/resume-and-list/`, `product/features/stage-records/`, `product/features/status-language/`
