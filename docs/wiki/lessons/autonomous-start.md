---
description: 자율 작업의 시작, 말로 맡기기, 이어받기, 보고서를 만들며 겪은 문제와 원인, 이 코드를 고칠 때와 시험을 쓸 때 지킬 것
---
# 자율 작업의 시작, 맡기기, 보고에서 배운 점

지금 어떻게 움직이는지는 [시작](../architecture/autonomous-start.md), [이어받기와 줄 서기](../architecture/autonomous-handover.md), [알림과 보고서](../architecture/autonomous-report.md)에 있다. 끝난 것을 모르고 기다린 일, 한 시간 넘게 걸리던 작은 작업, 무료 요금제에서 시작하지 못한 일은 [자율 작업에서 배운 점](autonomous-work.md)에 있다.

## 겪은 일

| 겪은 일 | 원인 | 바꾼 것 | 원본 기능 |
|---|---|---|---|
| 화면에는 검토자 2-4명과 작업 2개, 승인된 것은 1명과 3개일 수 있었음(코드로 봄) | hook이 질문의 첫 줄과 답만 봄 | 화면의 모든 줄을 견줌 | `start-binding` |
| 기획 하나를 맡기는 데 사람이 다섯 번 손을 댐 (2026-12-27) | 패치, 머지, 새 창, 명령, 버튼이 모두 사람의 일이었음 | 말 한마디로 하던 브랜치째 맡김 | `auto-handover` |
| 백그라운드 창에서 [시작]을 골라도 말없이 시작되지 않음 (2026-12-27) | 창의 환경 변수는 사람이 치는 백그라운드 창도 "보는 사람 없음"이라고 함 | 대화 기록으로 확인 | `auto-handover` |
| 번호를 정확히 말한 T-216이 빠지고 까닭도 틀림 (2026-12-28) | 폴더의 `TASKS.md`만 봄. 폴더가 main보다 뒤였음 | main에서도 찾음 | `handover-by-number` |
| 시작할 때 뺀 결정을 리더가 도는 중에 다시 넣을 수 있었음 | `add-task`가 제목만 받아 바로 더함 | 같은 함수로 봄 | `leader-gaps` |
| CRLF로 저장한 `TASKS.md`에서 작업이 0개로 읽힘. verify도 통과함 | 줄 끝의 `\r` 때문에 꼴이 맞지 않음 | 줄바꿈을 모두 읽음 | `leader-gaps` |
| `depends`에 설명을 붙이면 앞 작업을 기다리지 않음 | 번호를 글자 그대로 견줌 | 번호만 골라냄 | `leader-gaps` |
| 검토자 수를 정한 실행의 리더는 `risky:` 줄을 안내받지 못함 | 첫 지시가 수를 정하지 않았을 때만 말함 | 언제나 안내함 | `leader-gaps` |
| 사람이 정할 작업도 AI가 시작할 수 있었음 | 모델이 쓴 목록을 기록과 견주지 않음 | `TASKS.md`와 기획으로 판단 | `leave-decisions` |
| 끊긴 실행이 "도는 중"으로 보임 (2026-12-20) | 컴퓨터가 꺼진 것을 가리지 않음 | 실행기가 살아 있는지 봄 | `auto-finish-notice` |
| main의 CI(리눅스)에서 가끔 실패. 리눅스 컨테이너에서 되풀이하니 25번에 8번 (2026-12-28) | 다음 시작과 앞 끝이 같은 밀리초이면 시작하는 실행기가 안 보임 | 시각을 늘 뒤로 적음 | `next-start-same-moment` |
| 여섯 번 실패한 작업 하나가 이슈의 길이를 다 쓸 수 있었음 | 이름을 모두 실음 | 마지막 실패만 600자 | `failed-checks-report` |
| CI 실패에 "CI failure"만 있고, 최종 점검의 audit이 실패해도 "완성"으로 나옴 | 읽은 것을 보고서에 넘기지 않음 | 이름을 싣고 미완성으로 적음 | `report-gaps` |
| 공개 이슈에 이 컴퓨터의 폴더 이름이 나올 수 있었음 | 보류 이유마다 따로 걸러 몇 곳이 빠짐 | 올리기 전에 글 전체를 한 번 더 거름 | `public-report-words` |
| GitHub가 답하지 않으면 정지가 듣지 않음(코드로 봄) | `gh`에 제한 시간이 없었음 | 부름마다 1분 | `public-report-words` |
| 영어·중국어 프로젝트에서도 한국어만 나옴 | 글이 코드에 박혀 있었음 | 세 언어의 표 하나 | `auto-language` |
| 비밀 값 검사만 끝나도 "CI 통과"로 읽힘(판정 함수를 돌려 봄) | 기다릴 검사의 이름을 정하지 않음. GitHub의 필수 검사가 가려 주고 있었음 | 이름으로 봄 | `auto-without-protection` |
| 옮긴 파일과 한글 이름의 파일이 검토 생략 판정에서 잘못 읽힘(머지 전에 고침) | git의 기본 출력은 옮긴 파일을 한 경로로, 한글을 따옴표와 숫자로 적음 | 두 경로로, `-z`로 읽음 | `auto-fast` |
| 작업 목록이 끝내는 것보다 빨리 늚. 12-20에 16개, 12-28에 76개 | 검토에서 남은 것을 모두 작업으로 적음. 75개 중 57개가 AI의 것 | 실제로 생기는 것만 적음([리뷰](../architecture/review.md)) | `leftover-tasks` |

## 고칠 때 지킬 것

- 알 수 없는 것을 짐작하는 코드는 틀리는 경우가 계속 나온다. 끝난 브랜치가 다 들어갔는지 알아내는 코드는 머지 방식 16가지로 시험하고도 다음 검토에서 치명적 지적 셋이 나왔다. 잃는 것이 없는 쪽(모두 가져가기)으로 바꾸자 없앨 수 있었다.
- 낱말로 뜻을 알아보는 규칙은 하나를 막으면 평범한 말이 막힌다. 막는 말과 평소 말투를 함께 시험하고, 마지막 판단은 AI에게 둔다. "전부"는 작업을 가리킬 때만, "취소"는 기능 이름이 아닐 때만 센다.
- 허용하는 상태를 여러 곳에 적으면 한 곳을 빠뜨린다. main CI의 상태가 그랬고 `MAIN_OK` 하나로 모았다.
- 낱말 규칙과 사람에게 보이는 글이 같은 표에 있으면 한쪽이 다른 쪽을 덮어쓸 수 있다. 보고서의 글이 규칙으로 바뀐 적이 있다. 테스트가 이것을 본다.
- "시작했습니다"처럼 사람이 믿고 자러 가는 말은 실제로 일어난 것을 본 뒤에만 한다. 실행기가 맡자마자 끝나는 경우도 있다.
- 공개되는 글에 새 줄을 더하면 공개 규칙도 함께 적용한다. 규칙은 하나여야 한다.
- 껐다 켠 컴퓨터에서는 같은 pid를 다른 프로그램이 쓸 수 있다. 띄우기 전에 옛 pid를 지운다.

## 시험을 쓸 때

- 한 운영체제에만 있는 것(macOS 알림, `/usr/bin/caffeinate`)을 시험하면 다른 곳에서는 건너뛰고 통과로 센다. 실행기가 맥으로 알게 하되, 그 때문에 찾는 다른 프로그램까지 꾸민다. 둘 다 리눅스 CI에서야 드러났다.
- 가끔 실패하는 시험은 리눅스 컨테이너에서 그 시험만 되풀이해 본다. macOS에서는 한 번도 나지 않은 실패가 거기서는 세 번에 한 번 났다. 시험의 시각을 벌리기 전에 코드가 틀렸는지 본다.
- 관련 시험만 돌리면 다른 파일의 시험을 놓친다. 지시문의 문장 하나를 바꾸고 시험 파일 하나를 더하자 다른 두 파일의 시험 셋이 실패했다(2026-12-29). 바꾼 문장으로 시험 폴더를 찾아보고, 시험 파일을 더했으면 모든 시험 파일을 보는 `verify-temp-cleanup.test.mjs`도 돌린다.
- 바쁜 컴퓨터에서 실패하는 제한 시간은, 멈춘 프로세스가 스스로 끝나는 시간과 함께 늘린다. 제한만 늘리면 끊지 못한 것을 잡지 못한다(17.6초 걸려 16초 제한을 넘김. 20초를 40초로, 제한은 36초로).
- 한글이 없다는 것만 보면 중국어 프로젝트에 영어가 나와도 통과한다. 언어마다 대표 문구를 견준다.
- 새 규칙은 하나씩 지워 보고 시험이 실패하는지 본다.
- git 2.54는 커밋 뒤 뒤에서 저장소를 정리한다. 바로 복제하는 시험은 자동 정리를 끈다.
- 기준이 두 작업에 나뉘면 폴더도 나눈다. `acceptance.json`이 구현보다 먼저 main에 있으면 verify가 실패하므로, 먼저 승인된 기준은 다른 이름으로 두었다가 구현을 시작할 때 이름만 바꾼다.

원본: `product/features/<원본 기능>/`의 기획서와 검토 기록, 진행 기록(커밋 75fe38f0): `product/features/start-binding/`, `product/features/auto-handover/`, `product/features/auto-handover-work/`, `product/features/handover-by-number/`, `product/features/leave-decisions/`, `product/features/leader-gaps/`, `product/features/auto-finish-notice/`, `product/features/next-start-same-moment/`, `product/features/failed-checks-report/`, `product/features/report-gaps/`, `product/features/public-report-words/`, `product/features/auto-language/`, `product/features/auto-without-protection/`, `product/features/auto-fast/`, `product/features/leftover-tasks/`, `product/features/leftover-tasks-red-tests/`
