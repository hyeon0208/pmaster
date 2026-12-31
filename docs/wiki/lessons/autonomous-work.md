---
description: 자율 작업(/pmx-auto)에서 겪은 문제, 원인, 그래서 바꾼 것
---
# 자율 작업에서 배운 점

`/pmx-auto`를 쓰며 겪은 일이다. 지금 어떻게 움직이는지는 [자율 작업 실행기](../architecture/autonomous-runner.md)에 있다. 판정, 머지, 재개를 만들며 배운 점은 [여기](autonomous-judging.md)에, 함께 쓰는 `.git`과 함께 만들기에서 배운 점은 [여기](autonomous-git.md)에, 시작, 맡기기, 보고를 만들며 배운 점은 [여기](autonomous-start.md)에 있다.

| 겪은 일 | 원인 | 바꾼 것 | 원본 기능 |
|---|---|---|---|
| 13:20에 끝났는데 사람은 14:53까지 모르고 기다림 (2026-12-21) | 끝을 알리지 않았음 | 컴퓨터 알림과 창의 완료 안내 | `auto-finish-notice` |
| 간단한 작업도 한 시간이 넘게 걸림 | 같은 전체 검사를 되풀이하고 기다림 | CI가 판정하면 되풀이하지 않음 | `auto-fast` |
| 다 만든 뒤 완료 기준 때문에 되돌아가 20~35분을 더 씀 | 가벼운 기준 확인이 가장 비싼 단계 뒤에 있었음 | 기준을 먼저 확인 | `auto-criteria-first` |
| 다른 창의 `git push -u`에 실행이 두 번 멈춤 | 평범한 git 설정 변경까지 위험으로 봄 | 추적 설정은 비교에서 뺌 | `auto-criteria-first` |
| 막혔다고 한 작업도 검사를 통과하면 머지될 수 있었음 | 막혔다는 말을 보고서에만 적었음 | 바로 보류 | `auto-blocked-hold` |
| 자율 작업 안에서만 테스트 10개가 실패 (2026-12-17) | 테스트가 세션의 환경 변수를 물려받음 | 두 테스트 파일이 시작할 때 `PMX_AUTO_` 변수를 지움 | `auto-env-tests` |
| 검토자가 끝까지 낸 답을 버리고 검토를 한 번 더 함 (2026-12-25) | Claude Code가 그 세션을 오류로 표시했음. 왜 그랬는지는 모름 | 온전한 답인지 여러 가지로 확인하고 셈 | `review-answer-kept` |
| 무료 요금제의 비공개 저장소에서 시작할 수 없었음 (2026-12-25) | main 보호 규칙을 필수로 봄 | 없으면 알리고 시작 | `auto-without-protection` |

원본: `product/features/<원본 기능>/`의 기획서와 진행 기록, `docs/topics/autonomous-work.md`, `product/features/auto-env-tests/`의 결정 질문(커밋 ee95272a), `product/features/auto-finish-notice/`, `product/features/auto-fast/`, `product/features/auto-without-protection/`의 기획서(커밋 75fe38f0)
