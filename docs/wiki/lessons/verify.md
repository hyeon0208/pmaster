---
description: 완료 판정을 고치며 겪은 문제와 원인, 잰 수, 검사를 고칠 때와 시험을 쓸 때 지킬 것
---
# 완료 판정을 고치며 배운 점

지금 어떻게 움직이는지는 [완료 판정](../architecture/verify.md)에 있다.

## 겪은 일

| 겪은 일 | 원인 | 바꾼 것 | 원본 기능 |
|---|---|---|---|
| 이미 머지된 기준이 새 것으로 보여 거짓 실패(한 번에 8건) | GitHub에서 머지한 뒤 받지 않은 로컬 main과 견줌 | 뒤처졌으면 origin 쪽 | `verify-origin-base` |
| `/pmx-status`는 대기, verify는 완료라고 함 | 기준을 고르는 규칙이 두 개 | 규칙 하나 | `one-base-rule` |
| `main`이라는 태그가 있으면 judge가 다른 커밋의 검사기를 꺼냄. `origin/main`이라는 태그가 있으면 자율 작업의 다음 작업이 모두 보류됨 | git은 짧은 이름을 태그에서 먼저 찾음 | 전체 이름과 커밋 | `exact-base-ref` |
| 검사 0개로 VERIFIED | 기준을 찾지 못하면 HEAD를 HEAD와 견줌 | 기준이 없으면 통과가 아님 | `verify-needs-base` |
| 지우지 않은 테스트가 사라졌다고 실패. 반대로 테스트 45개는 지워도 몰랐음 | 글 속의 `/*`를 주석의 시작으로 읽음(65개 가운데 25개만 셈) | 코드, 글, 주석을 나누어 읽음 | `count-in-strings` |
| 돌지 않게 된 테스트의 수가 그대로 | 글 안의 모양도 셌음 | 코드에서 시작하는 것만 셈 | `tests-in-strings` |
| 검사가 38분 넘게 끝나지 않음 | SIGTERM을 무시하는 자식을 끝없이 기다렸고, 실패하면 한 번 더 돌았음(재현으로 본 원인. 그때의 프로세스로 확정하지는 못함) | 묶음째 끊고 다시 돌리지 않음 | `verify-hung-check` |
| 임시 폴더가 하루에 142GB(18만 개) 쌓여 디스크가 참 | 테스트 도우미가 만들기만 함. 완료 기준마다 다시 돌았음 | 명령마다 임시 폴더를 만들고 지움 | `verify-temp-cleanup` |
| verify 한 번이 약 11분, 그중 8분 20초가 완료 기준 | 하나씩 차례로 돌았음 | 함께 돌리기 | `verify-parallel` |
| 원인이 다른 실패 10건이 한 실수로 묶임 | 낱말 `assert`가 든 **통과한** 테스트의 줄이 서명이 됨 | 실패한 테스트의 이름 | `failure-signature` |
| 원인이 다른데 세 번째에 STOP | `grep -q`로 출력을 삼키면 무엇이 실패해도 종료 코드 1에 출력이 없음 | 따로 세고 두 배에서 멈춤 | `no-output-failure` |
| 단언 메시지 속 글이 테스트 이름이 됨 | 화면의 글에서 이름을 짐작함 | 도구의 보고서 | `exact-test-names` |
| 번호 하나를 두 작업이 씀(두 번) | 두 브랜치는 서로의 번호를 볼 수 없음 | 나중에 머지되는 쪽의 검사가 알림 | `task-number-twice` |
| gitleaks가 있는데 "없음"이라고 함 | 테스트의 가짜 도구가 입력을 읽지 않고 끝나 쓰기 오류가 났고, 모든 오류를 "없음"으로 알림 | 정말 없을 때만 그렇게 말함 | `gitleaks-error-reason` |
| 다른 검사가 함께 돌면 테스트가 실패 | 테스트가 공용 임시 폴더의 폴더를 모두 셌음 | 자기가 만든 것만 셈 | `prove-check-flaky` |

## 잰 수

- 읽기 함수: 저장소의 JavaScript, TypeScript 파일 282개와 섞어 만든 글 20,000개에서 TypeScript 파서와 같았다. 테스트 파일 114개의 수도 같았다(전에는 8개가 1~3개씩 많았다). 최근 커밋 90개(테스트 파일 변경 229건)에 대어 새로 실패하는 것이 없었다.
- 읽는 규칙을 하나씩 망가뜨린 76가지 가운데 75가지를 시험이 잡았다. 남은 하나는 결과가 같은 변경이었다.
- 끊기: SIGTERM을 무시하는 자식은 제한이 3초인데 12초 뒤에 돌아왔고 종료 코드 0이라 통과로 셌다. 전체 테스트는 CPU를 760초 썼다(2026-12-20). 실제 꼴로 멈춘 검사는 305초에 끊겼다.
- 함께 돌리기(완료 기준 177~181개, 11코어): 약 500초에서 6개씩 111~113초, 자율 작업이 함께 돌 때 183초.
- 실제 실패 54건에서 새 서명은 모두 첫 실패 테스트를 골랐다.
- gitleaks: 200KB 입력에서 150번 모두 쓰기 오류가 났다. 짧은 입력으로는 한 번도 나지 않았다.

## 검사를 고칠 때

- 통과로 잘못 읽히는 쪽을 먼저 본다. 모르면 INCONCLUSIVE다.
- 새로 세는 법을 만들면 전의 것도 함께 견준다. 처음 구현은 주석 바로 뒤의 정규식을 나눗셈으로 읽어, 전에 잡던 것을 놓쳤다. 검토자가 찾았다.
- CI의 `Verify (base checks)`는 main의 옛 검사기로 이 변경을 읽는다. 새 형식이나 새 칸을 같은 PR에서 쓰면 떨어진다.
- 짐작한 원인은 재현해 본다. "손자가 출력을 잡아서 멈춘다"는 짐작은 틀렸고, verify가 끊지 못한 까닭은 SIGTERM을 무시하는 자식이었다. 자식이 멈춘 것은 Node 25.8.0의 교착으로 보았다.
- 사람이 읽을 까닭을 함께 적는다. 까닭이 틀린 글("없음")은 없는 것보다 오래 헤매게 한다.
- 검사 이름이나 서명이 바뀌면 고친 뒤 처음 한 번은 STOP의 횟수가 이어지지 않는다.
- 새 검사는 `scripts/prove-check`로 증명한다. verify 자신의 버그를 고칠 때는 먼저 커밋한 실패하는 테스트의 red 확인이 증명이다.
- 실수 기록을 정리할 때: 고침이 머지되기 전에는 `resolved`로 적지 않는다. 막는 검사가 없으면 `already-enforced`라고 적지 않는다. 상태는 `open`으로 되돌릴 수 없으므로 먼저 사본을 둔다. 되돌릴 때는 그 id의 줄만 고친다: 파일째 되돌리면 다른 작업의 새 줄이 사라진다.

## 시험을 쓸 때

- 막는 것만 보지 않고 열어 두는 것도 본다. 모두 막는 구현도 통과하기 때문이다.
- 이미 통과하는 것은 완료 기준이 아니라 회귀 시험으로 둔다.
- "기록이 없다"를 보는 시험은 기록이 켜져 있었음도 함께 확인한다.
- `GITHUB_BASE_REF`, `NODE_TEST_CONTEXT` 같은 환경 변수가 새어 들지 않게 지운다.
- 공용 임시 폴더를 세지 않고, 살아 있는 테스트 파일의 수에 기대지 않는다. 그 파일을 고치면 깨진다.
- 가짜 도구는 입력을 끝까지 읽는다.
- 단언이 출력의 원문을 보이면 그 글이 도구 오류로 읽혀 판정이 바뀔 수 있다.
- 도구의 보고서 모양만 흉내 내지 말고 실제 도구를 한 번 돌려 본다.

원본: `product/features/<원본 기능>/`의 기획서, 검토 기록과 진행 기록(커밋 4c45bbb2): `product/features/verify-origin-base/`, `product/features/one-base-rule/`, `product/features/exact-base-ref/`, `product/features/verify-needs-base/`, `product/features/count-in-strings/`, `product/features/tests-in-strings/`, `product/features/verify-hung-check/`, `product/features/verify-temp-cleanup/`, `product/features/verify-parallel/`, `product/features/failure-signature/`, `product/features/no-output-failure/`, `product/features/exact-test-names/`, `product/features/task-number-twice/`, `product/features/gitleaks-error-reason/`, `product/features/prove-check-flaky/`
